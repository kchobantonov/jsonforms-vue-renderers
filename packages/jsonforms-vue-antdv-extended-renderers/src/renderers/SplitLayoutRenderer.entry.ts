import { and, or, rankWith, uiTypeIs } from '@jsonforms/core';
import { optionVariantIs } from '@chobantonov/jsonforms-vue-extended-renderers';
import SplitLayoutRenderer from './SplitLayoutRenderer.vue';

export const entry = {
  renderer: SplitLayoutRenderer,
  tester: rankWith(
    5,
    and(
      or(uiTypeIs('HorizontalLayout'), uiTypeIs('VerticalLayout')),
      optionVariantIs('splitter'),
    ),
  ),
};
