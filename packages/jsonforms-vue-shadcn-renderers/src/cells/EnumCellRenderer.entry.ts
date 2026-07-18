import { isEnumControl, rankWith, type JsonFormsCellRendererRegistryEntry } from '@jsonforms/core';
import cell from './EnumCellRenderer.vue';
export const enumCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell,
  tester: rankWith(4, isEnumControl),
};
