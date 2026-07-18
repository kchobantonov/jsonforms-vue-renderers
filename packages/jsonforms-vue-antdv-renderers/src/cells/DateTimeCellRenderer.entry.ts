import {
  isDateTimeControl,
  rankWith,
  type JsonFormsCellRendererRegistryEntry,
} from '@jsonforms/core';
import cell from './DateTimeCellRenderer.vue';
export const dateTimeCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell,
  tester: rankWith(3, isDateTimeControl),
};
export { dateTimeCellRendererEntry as entry };
