import dayjs from 'dayjs';
import { determineClearValue, parseDateTime } from '../util';

export { controlInputId as inputId } from '@chobantonov/jsonforms-vue-renderer-common';
export const isControlDisabled = (control: any): boolean => !control.enabled;
export const isReadonlyDisabled = (control: any): boolean => !control.enabled || control.readonly;

export const numberValue = (value: any, clearValue: any) =>
  value === null || value === '' || value === undefined ? clearValue : value;

export const pickerValue = (
  value: any,
  format: string,
  saveFormat: string,
  formats: readonly string[],
) => parseDateTime(value, [saveFormat, format, ...formats]);

export const pickerOutput = (
  value: any,
  saveFormat: string,
  clearValue = determineClearValue(''),
) => (value ? dayjs(value).format(saveFormat) : clearValue);
