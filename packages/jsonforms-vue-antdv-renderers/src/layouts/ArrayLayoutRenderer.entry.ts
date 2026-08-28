import {
  isObjectArrayWithNesting,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import ArrayLayoutRenderer from './ArrayLayoutRenderer.vue';

export const arrayLayoutRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: ArrayLayoutRenderer,
  tester: rankWith(4, isObjectArrayWithNesting),
};

export { arrayLayoutRendererEntry as entry };
