import type { JsonSchema } from '@jsonforms/core';
import dayjs from 'dayjs';
import { determineClearValue, parseDateTime } from '../util';

export const inputId = (control: any): string => control.id + '-input';
export const isInputDisabled = (control: any): boolean => !control.enabled;
export const isReadonlyDisabled = (control: any): boolean =>
  !control.enabled || control.readonly;

export const numberValue = (value: any, clearValue: any) =>
  value === null || value === '' || value === undefined ? clearValue : value;

export const selectOptions = (control: any) => control.options ?? [];

export const dateFormats = ['YYYY-MM-DD'];
export const timeFormats = ['HH:mm:ss', 'HH:mm'];
export const dateTimeFormats = [
  'YYYY-MM-DDTHH:mm:ss.SSSZ',
  'YYYY-MM-DDTHH:mm:ssZ',
  'YYYY-MM-DDTHH:mm:ss',
  'YYYY-MM-DD HH:mm:ss',
];

export const pickerValue = (
  value: any,
  format: string,
  saveFormat: string,
  formats: string[],
) => parseDateTime(value, [saveFormat, format, ...formats]);

export const pickerOutput = (value: any, saveFormat: string, clearValue = determineClearValue('')) =>
  value ? dayjs(value).format(saveFormat) : clearValue;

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
