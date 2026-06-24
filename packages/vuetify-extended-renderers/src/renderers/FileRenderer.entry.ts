import {
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import { isBase64FileControl } from '@chobantonov/jsonforms-vue-extended-renderers';

import fileRenderer from './FileRenderer.vue';

export const entry: JsonFormsRendererRegistryEntry = {
  renderer: fileRenderer,
  tester: rankWith(2, isBase64FileControl),
};
