import { labelCellSummary } from '@chobantonov/jsonforms-vue-renderer-common';
import type { JsonFormsCellRendererRegistryEntry } from '@jsonforms/core';
import cell from './CompositeCellRenderer.vue';
export const compositeCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell,
  tester: (ui) => (labelCellSummary(ui.options?.summary) ? 30 : 1),
};
export { compositeCellRendererEntry as entry };
