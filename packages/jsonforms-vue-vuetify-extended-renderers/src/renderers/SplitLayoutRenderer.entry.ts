import { rankWith, and, or, uiTypeIs, type JsonFormsRendererRegistryEntry } from '@jsonforms/core';

import splitLayoutRenderer from './SplitLayoutRenderer.vue';
export const entry: JsonFormsRendererRegistryEntry = {
  renderer: splitLayoutRenderer,
  tester: rankWith(
    5,
    or(
      uiTypeIs('SplitLayout'),
      and(
        or(uiTypeIs('HorizontalLayout'), uiTypeIs('VerticalLayout')),
        (ui) => String(ui.options?.variant ?? '').toLowerCase() === 'splitter',
      ),
    ),
  ),
};
