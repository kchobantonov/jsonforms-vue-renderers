import {
  and,
  isObjectArray,
  rankWith,
  uiTypeIs,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import ListWithDetailRenderer from './ListWithDetailRenderer.vue';

export const listWithDetailRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: ListWithDetailRenderer,
  tester: rankWith(4, and(uiTypeIs('ListWithDetail'), isObjectArray)),
};

export { listWithDetailRendererEntry as entry };
