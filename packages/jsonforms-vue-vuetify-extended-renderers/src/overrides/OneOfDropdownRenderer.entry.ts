import { oneOfDropdownTester } from '@chobantonov/jsonforms-vue-renderer-common';
import type { JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import OneOfRenderer from './OneOfRenderer.vue';

export const oneOfDropdownRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: OneOfRenderer,
  tester: oneOfDropdownTester,
};
