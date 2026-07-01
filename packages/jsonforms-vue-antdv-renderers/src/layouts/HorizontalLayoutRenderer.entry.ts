import {
  rankWith,
  uiTypeIs,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import HorizontalLayoutRenderer from './HorizontalLayoutRenderer.vue';

export const horizontalLayoutRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: HorizontalLayoutRenderer,
  tester: rankWith(2, uiTypeIs('HorizontalLayout')),
};

export { horizontalLayoutRendererEntry as entry };
