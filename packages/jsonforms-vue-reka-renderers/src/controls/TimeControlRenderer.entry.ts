import {
  isTimeControl,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import TimeControlRenderer from './TimeControlRenderer.vue';




export const timeControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: TimeControlRenderer,
  tester: rankWith(2, isTimeControl),
};

export { timeControlRendererEntry as entry };
