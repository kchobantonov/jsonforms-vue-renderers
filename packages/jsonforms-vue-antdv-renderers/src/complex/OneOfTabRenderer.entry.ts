import { and, optionIs, or, rankWith, type JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import { oneOfBranchControlTester } from '@chobantonov/jsonforms-vue-renderer-common';
import OneOfTabRenderer from './OneOfTabRenderer.vue';

export const oneOfTabRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: OneOfTabRenderer,
  tester: rankWith(
    5,
    and(oneOfBranchControlTester, or(optionIs('variant', 'tab'), optionIs('format', 'tabs'))),
  ),
};

export { oneOfTabRendererEntry as entry };
