import {
  and,
  isLayout,
  rankWith,
  uiTypeIs,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import GroupRenderer from './GroupRenderer.vue';

export const groupRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: GroupRenderer,
  tester: rankWith(1, and(uiTypeIs('Group'), isLayout)),
};

export { groupRendererEntry as entry };
