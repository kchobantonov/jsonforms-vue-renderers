import { and, optionIs, rankWith, type JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import { isArrayControl } from '@chobantonov/jsonforms-vue-extended-renderers';
import controlRenderer from './AgGridArrayControlRenderer.vue';

export const entry: JsonFormsRendererRegistryEntry = {
  renderer: controlRenderer,
  // Upstream enum arrays rank 5 even when the UI requests a grid.
  tester: rankWith(6, and(optionIs('variant', 'ag-grid'), isArrayControl)),
};
