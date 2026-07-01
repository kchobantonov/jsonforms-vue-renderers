import {
  and,
  isBooleanControl,
  optionIs,
  rankWith,
  type JsonFormsCellRendererRegistryEntry,
} from '@jsonforms/core';
import BooleanToggleCellRenderer from './BooleanToggleCellRenderer.vue';

export const booleanToggleCellRendererEntry: JsonFormsCellRendererRegistryEntry =
  {
    cell: BooleanToggleCellRenderer,
    tester: rankWith(3, and(isBooleanControl, optionIs('toggle', true))),
  };

export { booleanToggleCellRendererEntry as entry };
