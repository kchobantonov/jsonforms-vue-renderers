import { isUnrestrictedArray } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  and,
  uiTypeIs,
  isObjectArrayWithNesting,
  or,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import ArrayLayoutRenderer from './ArrayLayoutRenderer.vue';

export const arrayLayoutRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: ArrayLayoutRenderer,
  tester: rankWith(4, or(isObjectArrayWithNesting, and(uiTypeIs('Control'), isUnrestrictedArray))),
};

export { arrayLayoutRendererEntry as entry };
