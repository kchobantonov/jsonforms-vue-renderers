import type { JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import {
  checkboxChoiceTester,
  chipsChoiceTester,
  multiSelectChoiceTester,
} from '@chobantonov/jsonforms-vue-renderer-common';
import ChipsControlRenderer from './ChipsControlRenderer.vue';
import CheckboxChoiceRenderer from './CheckboxChoiceRenderer.vue';
import EnumArrayRenderer from './EnumArrayRenderer.vue';

export const enumArrayRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: CheckboxChoiceRenderer,
  tester: checkboxChoiceTester,
};

export const multiEnumSelectRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: EnumArrayRenderer,
  tester: multiSelectChoiceTester,
};

export const chipsRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: ChipsControlRenderer,
  tester: chipsChoiceTester,
};

export { enumArrayRendererEntry as entry };
