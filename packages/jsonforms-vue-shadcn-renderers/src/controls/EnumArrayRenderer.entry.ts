import { rankWith, type JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import {
  isCheckboxChoiceGroup,
  isChipsChoiceArray,
  isMultiSelectChoiceArray,
} from '@chobantonov/jsonforms-vue-renderer-common';
import ChipsControlRenderer from './ChipsControlRenderer.vue';
import CheckboxChoiceRenderer from './CheckboxChoiceRenderer.vue';
import EnumArrayRenderer from './EnumArrayRenderer.vue';

export const enumArrayRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: CheckboxChoiceRenderer,
  tester: rankWith(6, isCheckboxChoiceGroup),
};

export const multiEnumSelectRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: EnumArrayRenderer,
  tester: rankWith(10, isMultiSelectChoiceArray),
};

export const chipsRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: ChipsControlRenderer,
  tester: rankWith(11, isChipsChoiceArray),
};

export { enumArrayRendererEntry as entry };
