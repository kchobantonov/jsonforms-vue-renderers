import { textCellTester } from '@chobantonov/jsonforms-vue-renderer-common';
import type { JsonFormsCellRendererRegistryEntry } from '@jsonforms/core';
import cell from './TextCellRenderer.vue';
export const textCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell,
  tester: textCellTester,
};
