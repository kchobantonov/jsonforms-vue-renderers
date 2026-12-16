import { stringEnumSuggestions } from '@chobantonov/jsonforms-vue-renderer-common';
import {
  and,
  rankWith,
  schemaMatches,
  uiTypeIs,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import AnyOfStringOrEnumControlRenderer from './AnyOfStringOrEnumControlRenderer.vue';

const simpleAnyOf = and(
  uiTypeIs('Control'),
  schemaMatches((schema, rootSchema) => stringEnumSuggestions(schema, rootSchema) !== undefined),
);

export const anyOfStringOrEnumControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: AnyOfStringOrEnumControlRenderer,
  tester: rankWith(5, simpleAnyOf),
};

export { anyOfStringOrEnumControlRendererEntry as entry };
