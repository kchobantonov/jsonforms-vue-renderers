import type { JsonFormsCellRendererRegistryEntry } from '@jsonforms/core';
import { scalarCompositionRendererEntry } from '../renderers/ScalarCompositionRenderer.entry';
import ScalarCompositionCell from './ScalarCompositionCell.vue';

export const scalarCompositionCellEntry: JsonFormsCellRendererRegistryEntry = {
  tester: scalarCompositionRendererEntry.tester,
  cell: ScalarCompositionCell,
};
