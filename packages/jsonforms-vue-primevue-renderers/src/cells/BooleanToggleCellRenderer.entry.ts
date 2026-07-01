import {
  and,
  isBooleanControl,
  optionIs,
  rankWith,
  type JsonFormsCellRendererRegistryEntry,
} from '@jsonforms/core';
import cellRenderer from './BooleanToggleCellRenderer.vue';

export const entry: JsonFormsCellRendererRegistryEntry = {
  cell: cellRenderer,
  tester: rankWith(3, and(isBooleanControl, optionIs('toggle', true))),
};
