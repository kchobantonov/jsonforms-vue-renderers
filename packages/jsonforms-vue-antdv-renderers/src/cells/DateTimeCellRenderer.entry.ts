import { isDateTimeStringControl } from '@chobantonov/jsonforms-vue-renderer-common';
import { rankWith, type JsonFormsCellRendererRegistryEntry } from '@jsonforms/core';
import cell from './DateTimeCellRenderer.vue';
export const dateTimeCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell,
  tester: rankWith(3, isDateTimeStringControl),
};
export { dateTimeCellRendererEntry as entry };
