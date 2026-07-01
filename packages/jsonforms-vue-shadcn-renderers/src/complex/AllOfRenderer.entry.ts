import {
  isAllOfControl,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import AllOfRenderer from './AllOfRenderer.vue';

export const allOfRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: AllOfRenderer,
  tester: rankWith(3, isAllOfControl),
};

export { allOfRendererEntry as entry };
