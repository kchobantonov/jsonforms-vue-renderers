import {
  isNumberControl,
  rankWith,
  type JsonFormsCellRendererRegistryEntry,
} from '@jsonforms/core';
import NumberCellRenderer from './NumberCellRenderer.vue';

export const numberCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell: NumberCellRenderer,
  tester: rankWith(2, isNumberControl),
};

export { numberCellRendererEntry as entry };
