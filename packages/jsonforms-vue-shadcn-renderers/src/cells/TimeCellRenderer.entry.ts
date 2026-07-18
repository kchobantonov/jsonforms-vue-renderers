import { isTimeControl, rankWith, type JsonFormsCellRendererRegistryEntry } from '@jsonforms/core';
import cell from './TimeCellRenderer.vue';
export const timeCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell,
  tester: rankWith(3, isTimeControl),
};
