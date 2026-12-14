import {
  and,
  hasOption,
  not,
  optionIs,
  or,
  rankWith,
  schemaMatches,
  uiTypeIs,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import { scalarCompositionType } from '../util/scalarComposition';
import ScalarCompositionRenderer from './ScalarCompositionRenderer.vue';

export const scalarCompositionRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: ScalarCompositionRenderer,
  tester: rankWith(
    6,
    and(
      uiTypeIs('Control'),
      not(
        or(
          hasOption('detail'),
          optionIs('format', 'cards'),
          optionIs('format', 'tabs'),
          optionIs('variant', 'tab'),
        ),
      ),
      schemaMatches((schema, root) => scalarCompositionType(schema, root) !== undefined),
    ),
  ),
};
