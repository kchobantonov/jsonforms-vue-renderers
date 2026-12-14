import { rankWith, type JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import { isPasswordControl } from '@chobantonov/jsonforms-vue-renderer-common';
import PasswordControlRenderer from './PasswordControlRenderer.vue';

export const passwordControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: PasswordControlRenderer,
  tester: rankWith(4, isPasswordControl),
};

export { passwordControlRendererEntry as entry };
