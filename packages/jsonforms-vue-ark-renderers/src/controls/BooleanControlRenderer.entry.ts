import {
  isBooleanControl,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import BooleanControlRenderer from './BooleanControlRenderer.vue';




export const booleanControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: BooleanControlRenderer,
  tester: rankWith(1, isBooleanControl),
};

export { booleanControlRendererEntry as entry };
