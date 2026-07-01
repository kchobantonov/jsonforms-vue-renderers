import {
  isDateControl,
  rankWith,
  type JsonFormsCellRendererRegistryEntry,
} from '@jsonforms/core';
import DateCellRenderer from './DateCellRenderer.vue';

export const dateCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell: DateCellRenderer,
  tester: rankWith(2, isDateControl),
};

export { dateCellRendererEntry as entry };
