import {
  isObjectControl,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import ObjectRenderer from './ObjectRenderer.vue';

export const objectRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: ObjectRenderer,
  tester: rankWith(2, isObjectControl),
};

export { objectRendererEntry as entry };
