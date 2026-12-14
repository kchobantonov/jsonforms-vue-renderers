import {
  and,
  formatIs,
  isEnumControl,
  isStringControl,
  isDateControl,
  isDateTimeControl,
  isTimeControl,
  not,
  optionIs,
  or,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import { isMaskPattern } from '@chobantonov/jsonforms-vue-renderer-common';
import StringMaskControlRenderer from './StringMaskControlRenderer.vue';

export const stringMaskControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: StringMaskControlRenderer,
  tester: rankWith(
    3,
    and(
      isStringControl,
      (uischema) => isMaskPattern(uischema.options?.mask),
      not(
        or(
          isDateControl,
          isTimeControl,
          isDateTimeControl,
          isEnumControl,
          formatIs('password'),
          optionIs('format', 'code'),
        ),
      ),
    ),
  ),
};

export { stringMaskControlRendererEntry as entry };
