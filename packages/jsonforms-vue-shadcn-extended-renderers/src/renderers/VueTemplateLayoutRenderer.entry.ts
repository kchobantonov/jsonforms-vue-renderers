import {
  and,
  rankWith,
  uiTypeIs,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import { langIs } from '@chobantonov/jsonforms-vue-extended-renderers';
import VueTemplateLayoutRenderer from './VueTemplateLayoutRenderer.vue';

export const entry: JsonFormsRendererRegistryEntry = {
  renderer: VueTemplateLayoutRenderer,
  tester: rankWith(4, and(uiTypeIs('TemplateLayout'), langIs('vue'))),
};
