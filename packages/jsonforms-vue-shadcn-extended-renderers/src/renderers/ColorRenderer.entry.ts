import { colorControlTester } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import ColorRenderer from './ColorRenderer.vue';

export const entry: JsonFormsRendererRegistryEntry = {
  renderer: ColorRenderer,
  tester: colorControlTester,
};
