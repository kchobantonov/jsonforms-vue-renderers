import {
  isStringControl,
  rankWith,
  type JsonFormsCellRendererRegistryEntry,
} from '@jsonforms/core';
import cellRenderer from './TextCellRenderer.vue';

export const entry: JsonFormsCellRendererRegistryEntry = {
  cell: cellRenderer,
  tester: rankWith(1, isStringControl),
};
