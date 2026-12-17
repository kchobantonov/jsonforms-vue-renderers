import { and, not, optionIs, rankWith } from '@jsonforms/core';
import { isFileArrayControl } from '../core/fileSchema';
import { isArrayControl } from '../core/types';

// The explicit grid variant wins over ordinary and finite-choice arrays.
export const agGridArrayTester = rankWith(
  7,
  and(optionIs('variant', 'ag-grid'), isArrayControl, not(isFileArrayControl)),
);
