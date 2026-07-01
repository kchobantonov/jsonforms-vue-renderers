import {
  and,
  rankWith,
  schemaMatches,
  uiTypeIs,
  type JsonFormsRendererRegistryEntry,
  type JsonSchema,
} from '@jsonforms/core';
import AnyOfStringOrEnumControlRenderer from './AnyOfStringOrEnumControlRenderer.vue';
import { hasEnumAndText } from './common';

const simpleAnyOf = and(
  uiTypeIs('Control'),
  schemaMatches(
    (schema) => Array.isArray(schema.anyOf) && hasEnumAndText(schema.anyOf as JsonSchema[]),
  ),
);

export const anyOfStringOrEnumControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: AnyOfStringOrEnumControlRenderer,
  tester: rankWith(5, simpleAnyOf),
};

export { anyOfStringOrEnumControlRendererEntry as entry };
