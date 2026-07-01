import {
  isDateControl,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import DateControlRenderer from './DateControlRenderer.vue';




export const dateControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: DateControlRenderer,
  tester: rankWith(2, isDateControl),
};

export { dateControlRendererEntry as entry };
