import {
  and,
  isOneOfControl,
  optionIs,
  or,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import OneOfTabRenderer from './OneOfTabRenderer.vue';

export const oneOfTabRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: OneOfTabRenderer,
  tester: rankWith(
    4,
    and(isOneOfControl, or(optionIs('variant', 'tab'), optionIs('format', 'tabs'))),
  ),
};

export { oneOfTabRendererEntry as entry };
