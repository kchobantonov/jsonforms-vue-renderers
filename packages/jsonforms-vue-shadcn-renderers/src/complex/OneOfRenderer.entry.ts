import {
  and,
  isOneOfControl,
  optionIs,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import OneOfRenderer from './OneOfRenderer.vue';

export const oneOfRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: OneOfRenderer,
  tester: rankWith(4, and(isOneOfControl, optionIs('format', 'tabs'))),
};

export { oneOfRendererEntry as entry };
