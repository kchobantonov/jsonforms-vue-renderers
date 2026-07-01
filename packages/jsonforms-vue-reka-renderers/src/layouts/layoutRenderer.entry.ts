import {
  isLayout,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import VerticalLayoutRenderer from './VerticalLayoutRenderer.vue';

export const layoutRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: VerticalLayoutRenderer,
  tester: rankWith(0, isLayout),
};

export { layoutRendererEntry as entry };
