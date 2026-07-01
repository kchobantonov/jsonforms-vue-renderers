import {
  and,
  isOneOfControl,
  optionIs,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import OneOfTabRenderer from './OneOfTabRenderer.vue';

export const oneOfTabRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: OneOfTabRenderer,
  tester: rankWith(4, and(isOneOfControl, optionIs('variant', 'tab'))),
};

export { oneOfTabRendererEntry as entry };
