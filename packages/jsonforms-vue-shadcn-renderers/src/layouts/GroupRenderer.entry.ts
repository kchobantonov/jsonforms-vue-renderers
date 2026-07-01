import {
  rankWith,
  uiTypeIs,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import GroupRenderer from './GroupRenderer.vue';

export const groupRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: GroupRenderer,
  tester: rankWith(1, uiTypeIs('Group')),
};

export { groupRendererEntry as entry };
