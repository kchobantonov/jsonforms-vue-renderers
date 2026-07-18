import type { JsonFormsCellRendererRegistryEntry } from '@jsonforms/core';
import cell from './CompositeCellRenderer.vue';
export const entry: JsonFormsCellRendererRegistryEntry = {
  cell,
  tester: () => 1,
};
