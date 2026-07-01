import {
  isBooleanControl,
  rankWith,
  type JsonFormsCellRendererRegistryEntry,
} from '@jsonforms/core';
import cellRenderer from './BooleanCellRenderer.vue';

export const entry: JsonFormsCellRendererRegistryEntry = {
  cell: cellRenderer,
  tester: rankWith(2, isBooleanControl),
};
