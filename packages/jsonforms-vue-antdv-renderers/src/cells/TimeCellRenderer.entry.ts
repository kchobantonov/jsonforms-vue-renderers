import { isTimeStringControl } from '@chobantonov/jsonforms-vue-renderer-common';
import { rankWith, type JsonFormsCellRendererRegistryEntry } from '@jsonforms/core';
import TimeCellRenderer from './TimeCellRenderer.vue';

export const timeCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell: TimeCellRenderer,
  tester: rankWith(2, isTimeStringControl),
};

export { timeCellRendererEntry as entry };
