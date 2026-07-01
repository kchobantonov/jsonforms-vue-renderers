import {
  and,
  isBooleanControl,
  optionIs,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import BooleanToggleControlRenderer from './BooleanToggleControlRenderer.vue';




export const booleanToggleControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: BooleanToggleControlRenderer,
  tester: rankWith(3, and(isBooleanControl, optionIs('toggle', true))),
};

export { booleanToggleControlRendererEntry as entry };
