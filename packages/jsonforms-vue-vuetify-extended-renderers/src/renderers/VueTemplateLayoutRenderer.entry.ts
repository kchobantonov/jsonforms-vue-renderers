import {
  and,
  rankWith,
  uiTypeIs,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import { langIs } from '@chobantonov/jsonforms-vue-extended-renderers';

import vueTemplateLayoutRenderer from './VueTemplateLayoutRenderer.vue';
export const entry: JsonFormsRendererRegistryEntry = {
  renderer: vueTemplateLayoutRenderer,
  tester: rankWith(2, and(uiTypeIs('TemplateLayout'), langIs('vue'))),
};
