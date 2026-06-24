import {
  and,
  optionIs,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import { isArrayControl } from '@chobantonov/jsonforms-vue-extended-renderers';
import controlRenderer from './AgGridArrayControlRenderer.vue';

export const entry: JsonFormsRendererRegistryEntry = {
  renderer: controlRenderer,
  tester: rankWith(4, and(optionIs('variant', 'ag-grid'), isArrayControl)),
};
