import {
  isOneOfEnumControl,
  rankWith,
  type JsonFormsCellRendererRegistryEntry,
} from '@jsonforms/core';
import cell from './OneOfEnumCellRenderer.vue';
export const oneOfEnumCellRendererEntry: JsonFormsCellRendererRegistryEntry = {
  cell,
  tester: rankWith(4, isOneOfEnumControl),
};
