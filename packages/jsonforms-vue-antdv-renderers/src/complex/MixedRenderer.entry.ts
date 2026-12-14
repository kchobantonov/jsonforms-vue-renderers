import { rankWith, type JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import { isMixedControl } from '@chobantonov/jsonforms-vue-renderer-common';
import mixedRenderer from './MixedRenderer.vue';

export const mixedRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: mixedRenderer,
  tester: rankWith(20, isMixedControl),
};
