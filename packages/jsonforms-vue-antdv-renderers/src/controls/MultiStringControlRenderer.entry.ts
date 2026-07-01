import {
  and,
  isMultiLineControl,
  isStringControl,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import MultiStringControlRenderer from './MultiStringControlRenderer.vue';




export const multiStringControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: MultiStringControlRenderer,
  tester: rankWith(2, and(isStringControl, isMultiLineControl)),
};

export { multiStringControlRendererEntry as entry };
