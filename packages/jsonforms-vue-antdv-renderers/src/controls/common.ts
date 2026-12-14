import dayjs from 'dayjs';
import { determineClearValue, parseDateTime } from '../util';

export { controlInputId as inputId } from '@chobantonov/jsonforms-vue-renderer-common';
export const isControlDisabled = (control: any): boolean => !control.enabled;
export const isReadonlyDisabled = (control: any): boolean => !control.enabled || control.readonly;

export const numberValue = (value: any, clearValue: any) =>
  value === null || value === '' || value === undefined ? clearValue : value;

export const dateFormats = ['YYYY-MM-DD'];
export const timeFormats = ['HH:mm:ss', 'HH:mm'];
export const dateTimeFormats = [
  'YYYY-MM-DDTHH:mm:ss.SSSZ',
  'YYYY-MM-DDTHH:mm:ssZ',
  'YYYY-MM-DDTHH:mm:ss',
  'YYYY-MM-DD HH:mm:ss',
];

export const pickerValue = (value: any, format: string, saveFormat: string, formats: string[]) =>
  parseDateTime(value, [saveFormat, format, ...formats]);

export const pickerOutput = (
  value: any,
  saveFormat: string,
  clearValue = determineClearValue(''),
) => (value ? dayjs(value).format(saveFormat) : clearValue);
