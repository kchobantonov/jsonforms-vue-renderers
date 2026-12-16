export { controlInputId as inputId } from '@chobantonov/jsonforms-vue-renderer-common';
export const isDisabled = (control: any): boolean => !control.enabled || control.readonly;
