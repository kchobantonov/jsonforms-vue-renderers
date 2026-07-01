import {
  isOneOfEnumControl,
  rankWith,
  type JsonFormsCellRendererRegistryEntry,
} from '@jsonforms/core';
import OneOfEnumCellRenderer from './OneOfEnumCellRenderer.vue';

export const oneOfEnumCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell: OneOfEnumCellRenderer,
  tester: rankWith(3, isOneOfEnumControl),
};

export { oneOfEnumCellRendererEntry as entry };
