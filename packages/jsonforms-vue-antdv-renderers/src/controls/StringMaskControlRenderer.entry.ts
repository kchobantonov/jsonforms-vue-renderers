import {
  and,
  hasOption,
  isStringControl,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import StringMaskControlRenderer from './StringMaskControlRenderer.vue';




export const stringMaskControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: StringMaskControlRenderer,
  tester: rankWith(2, and(isStringControl, hasOption('mask'))),
};

export { stringMaskControlRendererEntry as entry };
