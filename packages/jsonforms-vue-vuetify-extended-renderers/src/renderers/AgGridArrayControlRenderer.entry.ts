import type { JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import { agGridArrayTester } from '@chobantonov/jsonforms-vue-extended-renderers';
import controlRenderer from './AgGridArrayControlRenderer.vue';

export const entry: JsonFormsRendererRegistryEntry = {
  renderer: controlRenderer,
  tester: agGridArrayTester,
};
