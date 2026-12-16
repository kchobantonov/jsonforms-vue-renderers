import {
  hasOption,
  isObjectArrayControl,
  isPrimitiveArrayControl,
  optionIs,
  or,
  type RankedTester,
} from '@jsonforms/core';

const supportedArray = or(isObjectArrayControl, isPrimitiveArrayControl);

export const isArrayTableRequested = or(
  optionIs('table', true),
  optionIs('format', 'table'),
  hasOption('columnDefs'),
  hasOption('rowDetail'),
);

export const arrayTableTester: RankedTester = (ui, schema, context) => {
  if (!supportedArray(ui, schema, context)) return -1;
  return isArrayTableRequested(ui, schema, context) ? 5 : 3;
};
