import {
  and,
  formatIs,
  isDateControl,
  isDateTimeControl,
  isEnumControl,
  isStringControl,
  isTimeControl,
  not,
  optionIs,
  or,
  rankWith,
} from '@jsonforms/core';
import { isMaskPattern } from './maskFormat';
import { isPasswordControl } from './password';

const hasSpecializedEditor = or(
  isDateControl,
  isDateTimeControl,
  isTimeControl,
  isEnumControl,
  isPasswordControl,
  formatIs('color'),
  optionIs('format', 'color'),
  formatIs('duration'),
  optionIs('format', 'duration'),
  optionIs('format', 'code'),
);

export const stringMaskTester = rankWith(
  3,
  and(isStringControl, (ui) => isMaskPattern(ui.options?.mask), not(hasSpecializedEditor)),
);
