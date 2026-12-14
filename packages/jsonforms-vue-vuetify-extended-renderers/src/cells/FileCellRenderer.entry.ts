import type { JsonFormsCellRendererRegistryEntry } from '@jsonforms/core';
import { entry as controlEntry } from '../renderers/FileRenderer.entry';
import cell from './FileCellRenderer.vue';

export const fileCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell,
  tester: controlEntry.tester,
};
