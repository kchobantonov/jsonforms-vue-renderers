import {
  NOT_APPLICABLE,
  type JsonFormsUISchemaRegistryEntry,
  type UISchemaElement,
  type UISchemaTester,
} from '@jsonforms/core';
import type { Ref } from 'vue';
import {
  detachedRuleData,
  guardRulePredicate,
  requireBooleanRuleResult,
  serializedRuleScript,
} from './rulePredicate';
import { createUISchemaMatchTester } from './uischemaMatch';

export const resolveUISchemaValidations = (
  uischema: UISchemaElement | undefined,
  config: Ref<Record<string, any> | undefined>,
): UISchemaElement | undefined => {
  if (!uischema) {
    return undefined;
  }

  const transformNode = (node: UISchemaElement): UISchemaElement => {
    const transformed = { ...node } as UISchemaElement;

    if (
      'rule' in transformed &&
      transformed.rule?.condition &&
      typeof transformed.rule.condition === 'object' &&
      'validate' in transformed.rule.condition &&
      typeof transformed.rule.condition.validate === 'string'
    ) {
      const evaluate = serializedRuleScript(transformed.rule.condition.validate);
      const guarded = guardRulePredicate(
        transformed.rule.effect,
        (context) => requireBooleanRuleResult(evaluate(detachedRuleData(context))),
        ({ code, message }) => console.warn(code, message),
        true,
      );
      const validate: typeof guarded = (context) => guarded({ ...context, config: config.value });

      transformed.rule = {
        ...transformed.rule,
        condition: { ...transformed.rule.condition, validate },
      };
    }

    if ('elements' in transformed && Array.isArray(transformed.elements)) {
      transformed.elements = transformed.elements.map(transformNode);
    }

    return transformed;
  };

  return transformNode(uischema);
};

interface RegistryInput {
  tester?: string | Function;
  match?: unknown;
  uischema: UISchemaElement;
}

function legacyRegistryTester(source: string, index: number): UISchemaTester {
  return (schema, schemaPath, path) => {
    try {
      const evaluate = new Function(
        'jsonSchema, schemaPath, path',
        `const NOT_APPLICABLE = -1; const tester = ${source}; return tester(jsonSchema, schemaPath, path);`,
      );
      const result = evaluate(schema, schemaPath, path);
      if (typeof result === 'number') return result;
      console.error(
        `Error at uischema tester[${index}]: invalid result type, expected number but got ${typeof result}`,
      );
    } catch (error) {
      console.error(`Error at uischema tester[${index}]: ${error}`);
    }
    return NOT_APPLICABLE;
  };
}

function resolveRegistryTester({ tester, match, uischema }: RegistryInput, index: number) {
  if (typeof tester === 'string') return legacyRegistryTester(tester, index);
  if (typeof tester === 'function') return tester as UISchemaTester;
  const matched = createUISchemaMatchTester(match);
  if (matched) return matched;
  if (tester == null && typeof (uischema as { name?: unknown })?.name === 'string') {
    return () => NOT_APPLICABLE;
  }
}

export function parseAndTransformUISchemaRegistryEntries(
  source?: string | RegistryInput[],
): JsonFormsUISchemaRegistryEntry[] {
  const entries: RegistryInput[] = typeof source === 'string' ? JSON.parse(source) : (source ?? []);
  return entries.flatMap((entry, index) => {
    const tester = resolveRegistryTester(entry, index);
    return tester ? [{ tester, uischema: entry.uischema }] : [];
  });
}
