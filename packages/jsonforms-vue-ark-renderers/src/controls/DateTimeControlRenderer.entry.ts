import {
  isDateTimeControl,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import DateTimeControlRenderer from './DateTimeControlRenderer.vue';




export const dateTimeControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: DateTimeControlRenderer,
  tester: rankWith(2, isDateTimeControl),
};

export { dateTimeControlRendererEntry as entry };
