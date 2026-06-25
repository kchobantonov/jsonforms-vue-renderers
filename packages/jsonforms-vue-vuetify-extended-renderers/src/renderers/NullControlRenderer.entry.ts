import {
  type JsonFormsRendererRegistryEntry,
  rankWith,
} from '@jsonforms/core';
import { isNullControl } from '@chobantonov/jsonforms-vue-extended-renderers';
import controlRenderer from './NullControlRenderer.vue';

export const entry: JsonFormsRendererRegistryEntry = {
  renderer: controlRenderer,
  tester: rankWith(1, isNullControl),
};
