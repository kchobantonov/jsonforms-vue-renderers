import { isDateTimeStringControl } from '@chobantonov/jsonforms-vue-renderer-common';
import { rankWith, type JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import DateTimeControlRenderer from './DateTimeControlRenderer.vue';

export const dateTimeControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: DateTimeControlRenderer,
  tester: rankWith(2, isDateTimeStringControl),
};

export { dateTimeControlRendererEntry as entry };
