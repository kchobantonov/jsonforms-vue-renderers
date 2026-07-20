import {
  isStringControl,
  rankWith,
  type JsonFormsCellRendererRegistryEntry,
} from '@jsonforms/core';
import cell from './TextCellRenderer.vue';
export const textCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell,
  tester: rankWith(1, isStringControl),
};
