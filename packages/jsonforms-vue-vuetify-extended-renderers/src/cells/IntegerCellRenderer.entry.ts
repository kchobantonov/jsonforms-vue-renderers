import {
  isIntegerControl,
  rankWith,
  type JsonFormsCellRendererRegistryEntry,
} from '@jsonforms/core';
import cell from './IntegerCellRenderer.vue';
export const integerCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell,
  tester: rankWith(3, isIntegerControl),
};
