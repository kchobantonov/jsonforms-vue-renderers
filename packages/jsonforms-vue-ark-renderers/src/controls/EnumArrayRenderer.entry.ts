import {
  and,
  rankWith,
  schemaMatches,
  uiTypeIs,
  type JsonFormsRendererRegistryEntry,
  type JsonSchema,
} from '@jsonforms/core';
import EnumArrayRenderer from './EnumArrayRenderer.vue';


const enumArrayTester = and(
  uiTypeIs('Control'),
  schemaMatches(
    (schema) =>
      schema.type === 'array' &&
      schema.uniqueItems === true &&
      typeof schema.items === 'object' &&
      !Array.isArray(schema.items) &&
      ((((schema.items as JsonSchema).enum?.length ?? 0) > 0) ||
        (((schema.items as JsonSchema).oneOf?.length ?? 0) > 0)),
  ),
);

export const enumArrayRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: EnumArrayRenderer,
  tester: rankWith(5, enumArrayTester),
};

export { enumArrayRendererEntry as entry };
