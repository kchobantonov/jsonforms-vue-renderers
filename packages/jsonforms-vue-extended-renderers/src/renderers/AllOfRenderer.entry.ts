import {
  authoredReferenceSchema,
  referencedRootTester,
} from '@chobantonov/jsonforms-vue-renderer-common';
import {
  isAllOfControl,
  isControl,
  or,
  rankWith,
  Resolve,
  type JsonFormsRendererRegistryEntry,
  type JsonSchema,
  type Tester,
} from '@jsonforms/core';
import { withRecursiveObject, type RecursiveObjectButton } from '../util/recursiveObject';
import AllOfContent from './AllOfRenderer.vue';

export const AllOfRenderer = withRecursiveObject(AllOfContent);

const isAllOfAlongsideObjectReference: Tester = (ui, schema, context) => {
  if (!isControl(ui) || !Array.isArray(authoredReferenceSchema(schema, ui)?.allOf)) return false;
  return isObjectWithoutAlternatives(
    Resolve.schema(schema, ui.scope, context?.rootSchema ?? schema),
  );
};

function isObjectWithoutAlternatives(schema: JsonSchema | undefined) {
  return (
    !!schema && !schema.anyOf && !schema.oneOf && (schema.type === 'object' || !!schema.properties)
  );
}

export const allOfRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: AllOfRenderer,
  tester: rankWith(4, or(referencedRootTester(isAllOfControl), isAllOfAlongsideObjectReference)),
};

export function createAllOfRendererEntry(
  button: RecursiveObjectButton,
): JsonFormsRendererRegistryEntry {
  return { ...allOfRendererEntry, renderer: withRecursiveObject(AllOfContent, button) };
}
