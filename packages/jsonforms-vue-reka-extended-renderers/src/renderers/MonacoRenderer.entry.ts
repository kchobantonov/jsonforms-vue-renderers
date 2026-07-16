import type { JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import { monacoControlTester } from '@chobantonov/jsonforms-vue-extended-renderers';
import MonacoRenderer from './MonacoRenderer.vue';

export const entry: JsonFormsRendererRegistryEntry = {
  renderer: MonacoRenderer,
  tester: monacoControlTester,
};
