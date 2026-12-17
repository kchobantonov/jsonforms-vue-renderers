import { isDateStringControl } from '@chobantonov/jsonforms-vue-renderer-common';
import { rankWith, type JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import DateControlRenderer from './DateControlRenderer.vue';

export const dateControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: DateControlRenderer,
  tester: rankWith(2, isDateStringControl),
};

export { dateControlRendererEntry as entry };
