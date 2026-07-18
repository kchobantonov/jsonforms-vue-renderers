import {
  isBooleanControl,
  rankWith,
  type JsonFormsCellRendererRegistryEntry,
} from '@jsonforms/core';
import cell from './BooleanCellRenderer.vue';
export const booleanCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell,
  tester: rankWith(2, isBooleanControl),
};
