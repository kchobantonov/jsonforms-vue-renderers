import {
  isObjectArrayControl,
  isPrimitiveArrayControl,
  or,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import ArrayControlRenderer from './ArrayControlRenderer.vue';

export const arrayControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: ArrayControlRenderer,
  tester: rankWith(3, or(isObjectArrayControl, isPrimitiveArrayControl)),
};

export { arrayControlRendererEntry as entry };
