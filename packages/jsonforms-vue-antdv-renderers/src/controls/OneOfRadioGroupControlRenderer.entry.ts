import {
  and,
  isOneOfEnumControl,
  optionIs,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import OneOfRadioGroupControlRenderer from './OneOfRadioGroupControlRenderer.vue';




export const oneOfRadioGroupControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: OneOfRadioGroupControlRenderer,
  tester: rankWith(20, and(isOneOfEnumControl, optionIs('format', 'radio'))),
};

export { oneOfRadioGroupControlRendererEntry as entry };
