import { compositeCellTester } from '@chobantonov/jsonforms-vue-renderer-common';
import type { JsonFormsCellRendererRegistryEntry } from '@jsonforms/core';
import cell from './CompositeCellRenderer.vue';
export const compositeCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell,
  tester: compositeCellTester,
};
export { compositeCellRendererEntry as entry };
