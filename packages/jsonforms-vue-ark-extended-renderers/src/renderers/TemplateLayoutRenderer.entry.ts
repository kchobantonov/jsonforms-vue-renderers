import { rankWith, uiTypeIs } from '@jsonforms/core';
import TemplateLayoutRenderer from './TemplateLayoutRenderer.vue';

export const entry = {
  renderer: TemplateLayoutRenderer,
  tester: rankWith(3, uiTypeIs('TemplateLayout')),
};
