import {
  isOneOfEnumControl,
  rankWith,
  type JsonFormsCellRendererRegistryEntry,
} from '@jsonforms/core';
import cellRenderer from './OneOfEnumCellRenderer.vue';

export const entry: JsonFormsCellRendererRegistryEntry = {
  cell: cellRenderer,
  tester: rankWith(3, isOneOfEnumControl),
};
