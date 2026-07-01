import {
  isNumberFormatControl,
  rankWith,
  type JsonFormsCellRendererRegistryEntry,
} from '@jsonforms/core';
import cellRenderer from './NumberFormatCellRenderer.vue';

export const entry: JsonFormsCellRendererRegistryEntry = {
  cell: cellRenderer,
  tester: rankWith(4, isNumberFormatControl),
};
