import type { JsonSchema } from '@jsonforms/core';
import dayjs from 'dayjs';
import type { ComputedRef } from 'vue';
import { determineClearValue, parseDateTime, type useArkControl } from '../util';

export type ArkControl = ReturnType<typeof useArkControl>;

export const isDisabled = (control: any): boolean =>
  !control.enabled || control.readonly;

export const inputId = (control: any): string => control.id + '-input';

export const numberValue = (value: any, clearValue: any) =>
  value === null || value === '' || value === undefined ? clearValue : value;

export type EnumOption = {
  label: string;
  value: any;
};

export const enumOptions = (control: any): EnumOption[] =>
  (control.options ?? []).map((option: any) => ({
    label: String(option.label ?? option.value),
    value: option.value,
  }));

export const dateInputValue = (
  value: any,
  format: string,
  saveFormat: string,
  formats: string[],
) => parseDateTime(value, [saveFormat, format, ...formats])?.format(format) ?? '';

export const dateOutputValue = (value: string, saveFormat: string) =>
  value ? dayjs(value).format(saveFormat) : determineClearValue('');

export const dateFormats = ['YYYY-MM-DD'];
export const timeFormats = ['HH:mm:ss', 'HH:mm'];
export const dateTimeFormats = [
  'YYYY-MM-DDTHH:mm:ss.SSSZ',
  'YYYY-MM-DDTHH:mm:ssZ',
  'YYYY-MM-DDTHH:mm:ss',
  'YYYY-MM-DD HH:mm:ss',
];

export const findEnumSchema = (schemas: JsonSchema[]) =>
  schemas.find(
    (schema) =>
      schema.enum !== undefined &&
      (schema.type === 'string' || schema.type === undefined),
  );

export const findTextSchema = (schemas: JsonSchema[]) =>
  schemas.find((schema) => schema.type === 'string' && schema.enum === undefined);

export const hasEnumAndText = (schemas: JsonSchema[]): boolean => {
  const enumSchema = findEnumSchema(schemas);
  const stringSchema = findTextSchema(schemas);
  const wrongType = schemas.find((schema) => schema.type && schema.type !== 'string');
  return !!enumSchema && !!stringSchema && !wrongType;
};

export const useNativeInput = (control: ArkControl) => ({
  id: inputId(control.control.value),
  disabled: isDisabled(control.control.value),
  readonly: control.control.value.readonly,
  autofocus: control.appliedOptions.value.focus,
  placeholder: control.appliedOptions.value.placeholder,
  ariaInvalid: !!control.control.value.errors,
});

export type JsonFormsControlLike = {
  control: ComputedRef<any>;
};
