import { rankWith, uiTypeIs } from '@jsonforms/core';
import { SharedTemplateRenderer as TemplateRenderer } from '@chobantonov/jsonforms-vue-extended-renderers';

export const entry = {
  renderer: TemplateRenderer,
  tester: rankWith(3, uiTypeIs('Template')),
};
