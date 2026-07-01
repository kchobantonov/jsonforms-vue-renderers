import { rankWith } from '@jsonforms/core';
import { isBase64FileControl } from '@chobantonov/jsonforms-vue-extended-renderers';
import FileRenderer from './FileRenderer.vue';

export const entry = {
  renderer: FileRenderer,
  tester: rankWith(3, isBase64FileControl),
};
