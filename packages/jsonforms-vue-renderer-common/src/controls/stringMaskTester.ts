import {
  and,
  formatIs,
  isEnumControl,
  isStringControl,
  not,
  optionIs,
  or,
  rankWith,
} from '@jsonforms/core';
import {
  isDateStringControl,
  isDateTimeStringControl,
  isTimeStringControl,
} from '../formats/temporalTesters';
import { isMaskPattern } from './maskFormat';
import { isPasswordControl } from './password';

const hasSpecializedEditor = or(
  isDateStringControl,
  isDateTimeStringControl,
  isTimeStringControl,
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
