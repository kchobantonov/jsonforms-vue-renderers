import { rankWith, uiTypeIs } from '@jsonforms/core';
import TemplateRenderer from './TemplateRenderer.vue';

export const entry = {
  renderer: TemplateRenderer,
  tester: rankWith(3, uiTypeIs('Template')),
};
