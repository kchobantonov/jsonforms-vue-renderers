import { isUnrestrictedArray } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  and,
  isObjectArray,
  or,
  rankWith,
  uiTypeIs,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import ListWithDetailRenderer from './ListWithDetailRenderer.vue';

export const listWithDetailRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: ListWithDetailRenderer,
  tester: rankWith(4, and(uiTypeIs('ListWithDetail'), or(isObjectArray, isUnrestrictedArray))),
};

export { listWithDetailRendererEntry as entry };
