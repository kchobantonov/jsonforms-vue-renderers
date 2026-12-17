import type {
  AndCondition,
  Condition,
  JsonFormsSubStates,
  OrCondition,
  SchemaBasedCondition,
  UISchemaElement,
  ValidateFunctionCondition,
} from '@jsonforms/core';
import {
  evalEnablement,
  evalReadonly,
  evalVisibility,
  resolveData,
  RuleEffect,
  toDataPathSegments,
  type ValidateFunctionContext,
} from '@jsonforms/core';
import { useJsonForms } from '@jsonforms/vue';
import cloneDeep from 'lodash/cloneDeep';
import { inject, toRaw } from 'vue';
import {
  readSegments,
  UIDiagnosticKey,
  type UIDiagnostic,
} from '@chobantonov/jsonforms-vue-renderer-common';
import {
  detachedRuleData,
  guardRulePredicate,
  requireBooleanRuleResult,
  RuleSchemaError,
  serializedRuleScript,
} from './rulePredicate';
import { runWithValidatorPolicy } from '../core/validatorPolicy';
import { formRuleValidator } from './ruleValidator';

type LayoutNode = UISchemaElement & { elements?: UISchemaElement[] };
type Report = (diagnostic: UIDiagnostic) => void;
type ConditionGroup = AndCondition | OrCondition;
const resolvers = new WeakMap<JsonFormsSubStates, ReturnType<typeof createRuleResolver>>();
const originalConditions = new WeakMap<Condition, Condition>();

const evaluateRule = {
  [RuleEffect.SHOW]: evalVisibility,
  [RuleEffect.HIDE]: (...args: Parameters<typeof evalVisibility>) => !evalVisibility(...args),
  [RuleEffect.ENABLE]: evalEnablement,
  [RuleEffect.DISABLE]: (...args: Parameters<typeof evalEnablement>) => !evalEnablement(...args),
  [RuleEffect.READONLY]: evalReadonly,
  [RuleEffect.WRITABLE]: (...args: Parameters<typeof evalReadonly>) => !evalReadonly(...args),
};

function isConditionGroup(condition: Condition): condition is ConditionGroup {
  return condition.type === 'AND' || condition.type === 'OR';
}

function hasSerializedCondition(condition: Condition): boolean {
  return isConditionGroup(condition)
    ? condition.conditions.some(hasSerializedCondition)
    : 'validate' in condition && typeof condition.validate === 'string';
}

function preserveLiteralScope(condition: Condition): Condition {
  if (!('scope' in condition) || typeof condition.scope !== 'string') return condition;
  const segments = toDataPathSegments(condition.scope);
  if (!segments[0]?.startsWith('[') && !segments.some((key) => key === '' || key.includes('.')))
    return condition;

  // Core flattens the authored scope into a dotted data path. Read the exact
  // pointer members relative to the current renderer path for these scopes.
  const scopedValue = ({ fullData, path }: ValidateFunctionContext) =>
    readSegments(resolveData(fullData, path ?? ''), segments);
  if (condition.type === 'LEAF' && 'expectedValue' in condition) {
    return { scope: '#', validate: (context) => scopedValue(context) === condition.expectedValue };
  }
  if ('validate' in condition && typeof condition.validate === 'function') {
    return {
      ...condition,
      scope: '#',
      validate: (context) => condition.validate({ ...context, data: scopedValue(context) }),
    };
  }
  return condition;
}

function createRuleResolver(form: JsonFormsSubStates, report: Report) {
  const preparedNodes = new WeakSet<UISchemaElement>();
  const preparedConditions = new WeakSet<Condition>();
  const validateRule = formRuleValidator(form);

  function protectSchema(condition: SchemaBasedCondition): ValidateFunctionCondition {
    const { schema, failWhenUndefined, ...metadata } = condition;
    return {
      ...metadata,
      validate: ({ data, config }) => {
        if (data === undefined && failWhenUndefined) return false;
        try {
          return runWithValidatorPolicy(
            config,
            () => validateRule(schema, cloneDeep(data)),
            report,
          );
        } catch (error) {
          throw new RuleSchemaError(error instanceof Error ? error.message : String(error));
        }
      },
    };
  }

  function protectFunction(
    condition: ValidateFunctionCondition,
    evaluate: (context: Parameters<ValidateFunctionCondition['validate']>[0]) => unknown,
  ): ValidateFunctionCondition {
    return {
      ...condition,
      validate: (context) =>
        requireBooleanRuleResult(evaluate.call(condition, detachedRuleData(context))),
    };
  }

  function transformCondition(condition: Condition): Condition {
    const raw = toRaw(condition);
    if (preparedConditions.has(raw)) return condition;
    const original = originalConditions.get(raw) ?? condition;
    const protectedCondition = preserveLiteralScope(isolateCondition(original));
    if (protectedCondition !== original) {
      preparedConditions.add(protectedCondition);
      originalConditions.set(protectedCondition, original);
    }
    return protectedCondition;
  }

  function isolateCondition(condition: Condition): Condition {
    if (isConditionGroup(condition)) {
      const conditions = condition.conditions.map(transformCondition);
      return conditions.some((child, index) => child !== condition.conditions[index])
        ? { ...condition, conditions }
        : condition;
    }
    if (condition.type === 'LEAF') return condition;
    if ('schema' in condition) return protectSchema(condition);
    if ('validate' in condition && typeof condition.validate === 'function')
      return protectFunction(condition, condition.validate);
    if ('validate' in condition && typeof condition.validate === 'string') {
      return protectFunction(condition, serializedRuleScript(condition.validate));
    }
    return condition;
  }

  function prepareRule(node: UISchemaElement) {
    const rule = node.rule;
    if (!rule) return undefined;
    const authored = originalConditions.get(toRaw(rule.condition)) ?? rule.condition;
    const condition = transformCondition(authored);
    if (condition === rule.condition) return rule;
    // Let JSON Forms evaluate the original scopes and group short-circuiting.
    // Guard the entire rule so a blocked predicate cannot enable an inverse rule.
    const predicate = { ...node, rule: { ...rule, condition } };
    const validate = guardRulePredicate(
      rule.effect,
      ({ fullData, path, config }) => {
        const ajv = form.core?.ajv;
        if (!ajv) throw new Error('The form validator is unavailable.');
        return evaluateRule[rule.effect](predicate, fullData, path ?? '', ajv, config);
      },
      report,
      hasSerializedCondition(authored),
    );
    const guarded = { scope: '#', validate };
    originalConditions.set(guarded, authored);
    return { ...rule, condition: guarded };
  }

  return function transformNode(node: UISchemaElement): UISchemaElement {
    if (preparedNodes.has(toRaw(node))) return node;
    const rule = prepareRule(node);
    const children = (node as LayoutNode).elements;
    const originalChildren = Array.isArray(children) ? children : undefined;
    const elements = originalChildren?.map(transformNode);
    const changedChildren = elements?.some((child, index) => child !== originalChildren?.[index]);
    if (rule === node.rule && !changedChildren) return node;
    const prepared = {
      ...node,
      ...(rule ? { rule } : {}),
      ...(changedChildren ? { elements } : {}),
    };
    preparedNodes.add(prepared);
    return prepared;
  };
}

export function useRuleResolver() {
  const form = useJsonForms();
  const report = inject(UIDiagnosticKey, (diagnostic: UIDiagnostic) =>
    console.warn(diagnostic.code, diagnostic.message),
  );
  let resolve = resolvers.get(form);
  if (!resolve) {
    resolve = createRuleResolver(form, report);
    resolvers.set(form, resolve);
  }
  return resolve;
}
