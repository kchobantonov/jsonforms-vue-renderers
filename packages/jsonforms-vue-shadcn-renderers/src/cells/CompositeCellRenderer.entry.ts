import type { JsonFormsCellRendererRegistryEntry } from '@jsonforms/core';
import cell from './CompositeCellRenderer.vue';
export const compositeCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell,
  tester: () => 1,
};
