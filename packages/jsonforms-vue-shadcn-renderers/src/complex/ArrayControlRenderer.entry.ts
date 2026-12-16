import { arrayTableTester } from '@chobantonov/jsonforms-vue-renderer-common';
import type { JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import ArrayControlRenderer from './ArrayControlRenderer.vue';

export const arrayControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: ArrayControlRenderer,
  tester: arrayTableTester,
};

export { arrayControlRendererEntry as entry };
