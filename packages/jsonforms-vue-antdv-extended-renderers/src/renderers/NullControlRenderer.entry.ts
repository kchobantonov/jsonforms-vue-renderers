import { rankWith } from '@jsonforms/core';
import { isNullControl } from '@chobantonov/jsonforms-vue-extended-renderers';
import NullControlRenderer from './NullControlRenderer.vue';

export const entry = {
  renderer: NullControlRenderer,
  tester: rankWith(3, isNullControl),
};
