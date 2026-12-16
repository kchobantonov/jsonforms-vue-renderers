import { textCellTester } from '@chobantonov/jsonforms-vue-renderer-common';
import type { JsonFormsCellRendererRegistryEntry } from '@jsonforms/core';
import TextCellRenderer from './TextCellRenderer.vue';

export const textCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell: TextCellRenderer,
  tester: textCellTester,
};

export { textCellRendererEntry as entry };
