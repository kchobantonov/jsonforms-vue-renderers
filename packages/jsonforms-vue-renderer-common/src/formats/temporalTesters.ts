import {
  and,
  isDateControl,
  isDateTimeControl,
  isStringControl,
  isTimeControl,
} from '@jsonforms/core';

export const isDateStringControl = and(isStringControl, isDateControl);
export const isDateTimeStringControl = and(isStringControl, isDateTimeControl);
export const isTimeStringControl = and(isStringControl, isTimeControl);
