import { isDateStringControl } from '@chobantonov/jsonforms-vue-renderer-common';
import { rankWith, type JsonFormsCellRendererRegistryEntry } from '@jsonforms/core';
import cell from './DateCellRenderer.vue';
export const dateCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell,
  tester: rankWith(3, isDateStringControl),
};
