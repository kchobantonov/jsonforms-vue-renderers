import { referencedRootTester } from '@chobantonov/jsonforms-vue-renderer-common';
import { isAnyOfControl, rankWith, type JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import AnyOfRenderer from './AnyOfRenderer.vue';

export const anyOfRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: AnyOfRenderer,
  tester: rankWith(3, referencedRootTester(isAnyOfControl)),
};

export { anyOfRendererEntry as entry };
