import {
  isNumberControl,
  rankWith,
  type JsonFormsCellRendererRegistryEntry,
} from '@jsonforms/core';
import cellRenderer from './NumberCellRenderer.vue';

export const entry: JsonFormsCellRendererRegistryEntry = {
  cell: cellRenderer,
  tester: rankWith(2, isNumberControl),
};
