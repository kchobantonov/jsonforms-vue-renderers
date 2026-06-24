import {
  type JsonFormsRendererRegistryEntry,
  rankWith,
} from '@jsonforms/core';
import { isDurationControl } from '@chobantonov/jsonforms-vue-extended-renderers';
import controlRenderer from './DurationRenderer.vue';

export const entry: JsonFormsRendererRegistryEntry = {
  renderer: controlRenderer,
  tester: rankWith(2, isDurationControl),
};
