import { rankWith, type JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import { isDataProviderSelectControl } from '@chobantonov/jsonforms-vue-extended-renderers';

import dataProviderSelectRenderer from './DataProviderSelectRenderer.vue';
export const entry: JsonFormsRendererRegistryEntry = {
  renderer: dataProviderSelectRenderer,
  // The explicit provider variant takes precedence over rank-11 enum controls.
  tester: rankWith(12, isDataProviderSelectControl),
};
