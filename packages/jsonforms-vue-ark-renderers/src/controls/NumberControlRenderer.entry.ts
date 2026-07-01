import {
  isNumberControl,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import NumberControlRenderer from './NumberControlRenderer.vue';




export const numberControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: NumberControlRenderer,
  tester: rankWith(1, isNumberControl),
};

export { numberControlRendererEntry as entry };
