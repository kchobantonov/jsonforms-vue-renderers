import {
  and,
  isEnumControl,
  optionIs,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import RadioGroupControlRenderer from './RadioGroupControlRenderer.vue';




export const radioGroupControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: RadioGroupControlRenderer,
  tester: rankWith(20, and(isEnumControl, optionIs('format', 'radio'))),
};

export { radioGroupControlRendererEntry as entry };
