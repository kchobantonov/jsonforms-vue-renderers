import {
  isNumberFormatControl,
  rankWith,
  type JsonFormsCellRendererRegistryEntry,
} from '@jsonforms/core';
import NumberFormatCellRenderer from './NumberFormatCellRenderer.vue';

export const numberFormatCellRendererEntry: JsonFormsCellRendererRegistryEntry =
  {
    cell: NumberFormatCellRenderer,
    tester: rankWith(4, isNumberFormatControl),
  };

export { numberFormatCellRendererEntry as entry };
