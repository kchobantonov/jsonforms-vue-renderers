import { and, rankWith, uiTypeIs } from '@jsonforms/core';
import { langIs } from '@chobantonov/jsonforms-vue-extended-renderers';
import TemplateLayoutRenderer from './TemplateLayoutRenderer.vue';

export const entry = {
  renderer: TemplateLayoutRenderer,
  tester: rankWith(
    3,
    and(uiTypeIs('TemplateLayout'), langIs('ractive', { matchMissingDefault: true })),
  ),
};
