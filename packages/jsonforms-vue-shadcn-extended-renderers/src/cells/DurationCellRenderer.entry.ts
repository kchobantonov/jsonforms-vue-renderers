import type { JsonFormsCellRendererRegistryEntry } from '@jsonforms/core';
import { durationCellTester } from '@chobantonov/jsonforms-vue-extended-renderers';
import cell from './DurationCellRenderer.vue';

export const durationCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell,
  tester: durationCellTester,
};
