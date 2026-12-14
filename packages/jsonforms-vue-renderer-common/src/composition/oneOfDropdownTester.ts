import {
  and,
  isOneOfControl,
  isOneOfEnumControl,
  not,
  optionIs,
  or,
  rankWith,
} from '@jsonforms/core';
export const oneOfDropdownTester = rankWith(
  5,
  and(
    isOneOfControl,
    not(
      or(
        isOneOfEnumControl,
        optionIs('format', 'cards'),
        optionIs('format', 'tabs'),
        optionIs('variant', 'tab'),
      ),
    ),
  ),
);
