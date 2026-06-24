import {
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import { isDataProviderSelectControl } from '@chobantonov/jsonforms-vue-extended-renderers';

import dataProviderSelectRenderer from './DataProviderSelectRenderer.vue';
export const entry: JsonFormsRendererRegistryEntry = {
  renderer: dataProviderSelectRenderer,
  tester: rankWith(11, isDataProviderSelectControl),
};
