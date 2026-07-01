import {
  rankWith,
  uiTypeIs,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import VerticalLayoutRenderer from './VerticalLayoutRenderer.vue';

export const verticalLayoutRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: VerticalLayoutRenderer,
  tester: rankWith(2, uiTypeIs('VerticalLayout')),
};

export { verticalLayoutRendererEntry as entry };
