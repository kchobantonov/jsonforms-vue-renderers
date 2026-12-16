import {
  and,
  hasOption,
  isControl,
  not,
  optionIs,
  or,
  rankWith,
  Resolve,
  schemaMatches,
  uiTypeIs,
  type JsonFormsRendererRegistryEntry,
  type Tester,
} from '@jsonforms/core';
import { authoredReferenceSchema } from '@chobantonov/jsonforms-vue-renderer-common';
import { scalarCompositionType, scalarReferenceComposition } from '../util/scalarComposition';
import ScalarCompositionRenderer from './ScalarCompositionRenderer.vue';

const matchesScalarComposition = schemaMatches(
  (schema, root) => scalarCompositionType(schema, root) !== undefined,
);

const isScalarComposition: Tester = (ui, schema, context) => {
  if (!isControl(ui)) return false;
  const authored = authoredReferenceSchema(schema, ui);
  if (!authored) return matchesScalarComposition(ui, schema, context);
  const root = context?.rootSchema ?? schema;
  const resolved = Resolve.schema(schema, ui.scope, root);
  return (
    !!resolved &&
    scalarCompositionType(scalarReferenceComposition(resolved, authored), root) !== undefined
  );
};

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
      isScalarComposition,
    ),
  ),
};
