import type { JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import { stringEnumSuggestionsTester } from '@chobantonov/jsonforms-vue-renderer-common';
import AnyOfStringOrEnumControlRenderer from './AnyOfStringOrEnumControlRenderer.vue';

export const anyOfStringOrEnumControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: AnyOfStringOrEnumControlRenderer,
  tester: stringEnumSuggestionsTester,
};

export { anyOfStringOrEnumControlRendererEntry as entry };
