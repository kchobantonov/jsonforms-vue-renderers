import {
  isNumberControl,
  rankWith,
  type JsonFormsCellRendererRegistryEntry,
} from '@jsonforms/core';
import cell from './NumberCellRenderer.vue';
export const numberCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell,
  tester: rankWith(2, isNumberControl),
};
