import {
  isIntegerControl,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import IntegerControlRenderer from './IntegerControlRenderer.vue';




export const integerControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: IntegerControlRenderer,
  tester: rankWith(1, isIntegerControl),
};

export { integerControlRendererEntry as entry };
