import {
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import { isDataProviderSelectControl } from '@chobantonov/jsonforms-vue-extended-renderers';
import DataProviderSelectRenderer from './DataProviderSelectRenderer.vue';

export const entry: JsonFormsRendererRegistryEntry = {
  renderer: DataProviderSelectRenderer,
  tester: rankWith(11, isDataProviderSelectControl),
};
