import {
  isBooleanControl,
  rankWith,
  type JsonFormsCellRendererRegistryEntry,
} from '@jsonforms/core';
import BooleanCellRenderer from './BooleanCellRenderer.vue';

export const booleanCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell: BooleanCellRenderer,
  tester: rankWith(2, isBooleanControl),
};

export { booleanCellRendererEntry as entry };
