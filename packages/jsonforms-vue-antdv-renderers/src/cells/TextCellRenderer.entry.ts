import {
  isStringControl,
  rankWith,
  type JsonFormsCellRendererRegistryEntry,
} from '@jsonforms/core';
import TextCellRenderer from './TextCellRenderer.vue';

export const textCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell: TextCellRenderer,
  tester: rankWith(1, isStringControl),
};

export { textCellRendererEntry as entry };
