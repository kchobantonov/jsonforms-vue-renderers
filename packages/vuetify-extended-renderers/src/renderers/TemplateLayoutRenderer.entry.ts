import {
  and,
  rankWith,
  uiTypeIs,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import { langIs } from '@chobantonov/jsonforms-vue-extended-renderers';

import templateLayoutRenderer from './TemplateLayoutRenderer.vue';
export const entry: JsonFormsRendererRegistryEntry = {
  renderer: templateLayoutRenderer,
  tester: rankWith(
    2,
    and(uiTypeIs('TemplateLayout'), langIs('ractive', { matchMissingDefault: true })),
  ),
};
