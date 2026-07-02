import {
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import { isMixedControl } from '@chobantonov/jsonforms-vue-extended-renderers';
import mixedRenderer from './MixedRenderer.vue';

export const mixedRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: mixedRenderer,
  tester: rankWith(20, isMixedControl),
};
