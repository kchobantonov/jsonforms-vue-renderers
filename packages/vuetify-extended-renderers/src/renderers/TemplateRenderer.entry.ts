import {
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import { isTemplateWithName } from '@chobantonov/jsonforms-vue-extended-renderers';

import templateRenderer from './TemplateRenderer.vue';

export const entry: JsonFormsRendererRegistryEntry = {
  renderer: templateRenderer,
  tester: rankWith(2, isTemplateWithName),
};
