import {
  isOneOfControl,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import OneOfRenderer from './OneOfRenderer.vue';

export const oneOfDefaultRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: OneOfRenderer,
  tester: rankWith(2, isOneOfControl),
};

export { oneOfDefaultRendererEntry as entry };
