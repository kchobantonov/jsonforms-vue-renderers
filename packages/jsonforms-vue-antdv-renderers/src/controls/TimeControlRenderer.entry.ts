import { isTimeStringControl } from '@chobantonov/jsonforms-vue-renderer-common';
import { rankWith, type JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import TimeControlRenderer from './TimeControlRenderer.vue';

export const timeControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: TimeControlRenderer,
  tester: rankWith(2, isTimeStringControl),
};

export { timeControlRendererEntry as entry };
