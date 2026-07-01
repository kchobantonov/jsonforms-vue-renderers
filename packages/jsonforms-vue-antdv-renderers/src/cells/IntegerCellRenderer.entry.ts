import {
  isIntegerControl,
  rankWith,
  type JsonFormsCellRendererRegistryEntry,
} from '@jsonforms/core';
import IntegerCellRenderer from './IntegerCellRenderer.vue';

export const integerCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell: IntegerCellRenderer,
  tester: rankWith(2, isIntegerControl),
};

export { integerCellRendererEntry as entry };
