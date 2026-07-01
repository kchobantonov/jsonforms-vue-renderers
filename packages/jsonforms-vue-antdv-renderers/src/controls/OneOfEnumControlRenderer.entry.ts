import {
  isOneOfEnumControl,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import OneOfEnumControlRenderer from './OneOfEnumControlRenderer.vue';




export const oneOfEnumControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: OneOfEnumControlRenderer,
  tester: rankWith(5, isOneOfEnumControl),
};

export { oneOfEnumControlRendererEntry as entry };
