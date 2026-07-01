import {
  isEnumControl,
  rankWith,
  type JsonFormsCellRendererRegistryEntry,
} from '@jsonforms/core';
import EnumCellRenderer from './EnumCellRenderer.vue';

export const enumCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell: EnumCellRenderer,
  tester: rankWith(2, isEnumControl),
};

export { enumCellRendererEntry as entry };
