import { rankWith, uiTypeIs, type JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import { SharedTemplateRenderer as templateRenderer } from '@chobantonov/jsonforms-vue-extended-renderers';

export const entry: JsonFormsRendererRegistryEntry = {
  renderer: templateRenderer,
  tester: rankWith(2, uiTypeIs('Template')),
};
