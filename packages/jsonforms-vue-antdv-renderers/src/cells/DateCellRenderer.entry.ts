import { isDateStringControl } from '@chobantonov/jsonforms-vue-renderer-common';
import { rankWith, type JsonFormsCellRendererRegistryEntry } from '@jsonforms/core';
import DateCellRenderer from './DateCellRenderer.vue';

export const dateCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell: DateCellRenderer,
  tester: rankWith(2, isDateStringControl),
};

export { dateCellRendererEntry as entry };
