import {
  and,
  formatIs,
  isStringControl,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import PasswordControlRenderer from './PasswordControlRenderer.vue';




export const passwordControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: PasswordControlRenderer,
  tester: rankWith(2, and(isStringControl, formatIs('password'))),
};

export { passwordControlRendererEntry as entry };
