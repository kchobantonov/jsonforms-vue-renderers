import {
  NOT_APPLICABLE,
  type JsonFormsUISchemaRegistryEntry,
  type UISchemaElement,
  type UISchemaTester,
} from '@jsonforms/core';
import type { Ref } from 'vue';
import { detachedRuleData, guardSerializedRule, serializedRuleScript } from './serializedRule';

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
      const guarded = guardSerializedRule(
        transformed.rule.effect,
        (context) => evaluate(detachedRuleData(context)),
        ({ code, message }) => console.warn(code, message),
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

export const parseAndTransformUISchemaRegistryEntries = (
  uischemaRegistryEntries?:
    | string
    | {
        tester?: string | Function;
        uischema: UISchemaElement;
      }[],
): JsonFormsUISchemaRegistryEntry[] => {
  const uischemasMap: {
    tester?: string | Function;
    uischema: UISchemaElement;
  }[] =
    typeof uischemaRegistryEntries === 'string'
      ? JSON.parse(uischemaRegistryEntries)
      : (uischemaRegistryEntries ?? []);

  return uischemasMap
    .map((elem, index) => {
      if (typeof elem.tester === 'string') {
        const action: UISchemaTester = (jsonSchema, schemaPath, path) => {
          try {
            const tester = new Function(
              'jsonSchema, schemaPath, path',
              `const NOT_APPLICABLE = -1; const tester = ${elem.tester}; return tester(jsonSchema, schemaPath, path);`,
            );
            const result = tester(jsonSchema, schemaPath, path);
            if (typeof result !== 'number') {
              console.error(
                `Error at uischema tester[${index}]: invalid result type, expected number but got ${typeof result}`,
              );
            }
            return typeof result === 'number' ? result : NOT_APPLICABLE;
          } catch (e) {
            console.error(`Error at uischema tester[${index}]: ${e}`);
            return NOT_APPLICABLE;
          }
        };
        return {
          tester: action,
          uischema: elem.uischema,
        };
      } else if (typeof elem.tester === 'function') {
        return {
          tester: elem.tester as UISchemaTester,
          uischema: elem.uischema,
        };
      }
      if (elem.tester == null && typeof (elem.uischema as { name?: unknown })?.name === 'string') {
        return { tester: () => NOT_APPLICABLE, uischema: elem.uischema };
      }
      return null;
    })
    .filter((x) => !!x) as JsonFormsUISchemaRegistryEntry[];
};
