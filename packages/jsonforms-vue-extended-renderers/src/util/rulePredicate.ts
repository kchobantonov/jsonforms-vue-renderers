import { RuleEffect, type Rule, type ValidateFunctionContext } from '@jsonforms/core';
import cloneDeep from 'lodash/cloneDeep';
import { allowsScriptEvaluation } from '../core/scriptSecurity';
import { presentationWarning, type UIDiagnostic } from '@chobantonov/jsonforms-vue-renderer-common';

type EvaluateCondition = (context: ValidateFunctionContext) => boolean;
type EvaluateScript = (context: ValidateFunctionContext) => unknown;

export class RuleSchemaError extends Error {}

export function detachedRuleData(context: ValidateFunctionContext): ValidateFunctionContext {
  // Clone both values together to preserve the relationship between them.
  return { ...context, ...cloneDeep({ data: context.data, fullData: context.fullData }) };
}

export function requireBooleanRuleResult(result: unknown): boolean {
  if (typeof result === 'boolean') return result;
  if (result instanceof Promise) void result.catch(() => undefined);
  throw new Error('A rule predicate must return a boolean synchronously.');
}

export function serializedRuleScript(source: string): EvaluateScript {
  let evaluate: EvaluateScript | undefined;
  return (context) => {
    evaluate ??= new Function('context', `return (${source}\n)(context);`) as EvaluateScript;
    return evaluate(context);
  };
}

export function guardRulePredicate(
  effect: Rule['effect'],
  evaluate: EvaluateCondition,
  report: (diagnostic: UIDiagnostic) => void,
  requiresPermission: boolean,
): EvaluateCondition {
  const restricted =
    effect === RuleEffect.DISABLE || effect === RuleEffect.HIDE || effect === RuleEffect.READONLY;
  let previous: string | undefined;

  function fail(code: string, message: string) {
    const warning = `${code}: ${message}`;
    if (previous !== warning) {
      previous = warning;
      report(presentationWarning(code, message));
    }
    return restricted;
  }

  return (context) => {
    if (requiresPermission && !allowsScriptEvaluation(context.config)) {
      return fail(
        'rule.evaluationDisabled',
        'Enable jsonformsExtended.security.allowScriptEvaluation to run trusted rule predicates.',
      );
    }
    try {
      const result = evaluate(context);
      previous = undefined;
      return result;
    } catch (error) {
      return fail(
        error instanceof RuleSchemaError ? 'rule.validationFailed' : 'rule.evaluationFailed',
        error instanceof Error ? error.message : String(error),
      );
    }
  };
}
