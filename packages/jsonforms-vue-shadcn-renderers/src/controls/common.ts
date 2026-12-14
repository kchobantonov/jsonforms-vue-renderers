export { controlInputId as inputId } from '@chobantonov/jsonforms-vue-renderer-common';
export const isDisabled = (control: any): boolean => !control.enabled || control.readonly;

export const dateFormats = ['YYYY-MM-DD'];
export const timeFormats = ['HH:mm:ss', 'HH:mm'];
export const dateTimeFormats = [
  'YYYY-MM-DDTHH:mm:ss.SSSZ',
  'YYYY-MM-DDTHH:mm:ssZ',
  'YYYY-MM-DDTHH:mm:ss',
  'YYYY-MM-DD HH:mm:ss',
];
