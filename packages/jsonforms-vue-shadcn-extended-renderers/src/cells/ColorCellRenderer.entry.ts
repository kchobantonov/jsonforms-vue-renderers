import { colorCellTester } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { JsonFormsCellRendererRegistryEntry } from '@jsonforms/core';
import cell from './ColorCellRenderer.vue';

export const colorCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell,
  tester: colorCellTester,
};
