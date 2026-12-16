import { and, optionIs, or, rankWith, type JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import { oneOfBranchControlTester } from '@chobantonov/jsonforms-vue-renderer-common';
import OneOfRenderer from './OneOfRenderer.vue';

export const oneOfRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: OneOfRenderer,
  tester: rankWith(
    5,
    and(oneOfBranchControlTester, or(optionIs('variant', 'tab'), optionIs('format', 'tabs'))),
  ),
};

export { oneOfRendererEntry as entry };
