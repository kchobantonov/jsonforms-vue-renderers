import { isNullControl } from '@chobantonov/jsonforms-vue-extended-renderers';
import { rankWith, type JsonFormsCellRendererRegistryEntry } from '@jsonforms/core';
import cell from './NullCellRenderer.vue';

export const nullCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell,
  tester: rankWith(4, isNullControl),
};
