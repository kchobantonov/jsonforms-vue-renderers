import {
  isTimeControl,
  rankWith,
  type JsonFormsCellRendererRegistryEntry,
} from '@jsonforms/core';
import TimeCellRenderer from './TimeCellRenderer.vue';

export const timeCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell: TimeCellRenderer,
  tester: rankWith(2, isTimeControl),
};

export { timeCellRendererEntry as entry };
