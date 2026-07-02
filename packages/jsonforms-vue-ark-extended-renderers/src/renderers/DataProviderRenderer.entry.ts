import {
  rankWith,
  uiTypeIs,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import DataProviderRenderer from './DataProviderRenderer.vue';

export const entry: JsonFormsRendererRegistryEntry = {
  renderer: DataProviderRenderer,
  tester: rankWith(1, uiTypeIs('DataProvider')),
};
