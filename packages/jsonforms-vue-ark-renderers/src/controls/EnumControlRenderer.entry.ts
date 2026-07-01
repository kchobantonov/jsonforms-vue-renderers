import {
  isEnumControl,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import EnumControlRenderer from './EnumControlRenderer.vue';




export const enumControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: EnumControlRenderer,
  tester: rankWith(2, isEnumControl),
};

export { enumControlRendererEntry as entry };
