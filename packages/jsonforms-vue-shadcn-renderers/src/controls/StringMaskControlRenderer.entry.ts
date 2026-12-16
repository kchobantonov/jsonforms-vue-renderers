import type { JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import { stringMaskTester } from '@chobantonov/jsonforms-vue-renderer-common';
import StringMaskControlRenderer from './StringMaskControlRenderer.vue';

export const stringMaskControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: StringMaskControlRenderer,
  tester: stringMaskTester,
};

export { stringMaskControlRendererEntry as entry };
