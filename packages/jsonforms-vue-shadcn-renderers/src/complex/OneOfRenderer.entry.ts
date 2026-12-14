import {
  and,
  isOneOfControl,
  optionIs,
  or,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import OneOfRenderer from './OneOfRenderer.vue';

export const oneOfRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: OneOfRenderer,
  tester: rankWith(
    4,
    and(isOneOfControl, or(optionIs('variant', 'tab'), optionIs('format', 'tabs'))),
  ),
};

export { oneOfRendererEntry as entry };
