import {
  and,
  isOneOfControl,
  isOneOfEnumControl,
  not,
  optionIs,
  or,
  rankWith,
} from '@jsonforms/core';
import { referencedRootTester } from './referencedRootTester';

export const oneOfBranchControlTester = referencedRootTester(isOneOfControl);

export const oneOfDropdownTester = rankWith(
  5,
  referencedRootTester(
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
  ),
);
