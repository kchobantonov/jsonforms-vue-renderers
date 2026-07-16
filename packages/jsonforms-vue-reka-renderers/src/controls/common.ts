import type { JsonSchema } from '@jsonforms/core';
import { CalendarDate, CalendarDateTime, Time, type DateValue } from '@internationalized/date';
import dayjs from 'dayjs';
import { determineClearValue, parseDateTime } from '../util';

export const inputId = (control: any): string => control.id + '-input';
export const isDisabled = (control: any): boolean => !control.enabled || control.readonly;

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

export const dateInputValue = (value: any, format: string, saveFormat: string, formats: string[]) =>
  parseDateTime(value, [saveFormat, format, ...formats])?.format(format) ?? '';

export const dateOutputValue = (value: string, saveFormat: string) =>
  value ? dayjs(value).format(saveFormat) : determineClearValue('');

export const toCalendarDate = (
  value: unknown,
  saveFormat: string,
  formats: string[],
): CalendarDate | undefined => {
  const parsed = parseDateTime(value, [saveFormat, ...formats]);
  return parsed ? new CalendarDate(parsed.year(), parsed.month() + 1, parsed.date()) : undefined;
};

export const toCalendarDateTime = (
  value: unknown,
  saveFormat: string,
  formats: string[],
): CalendarDateTime | undefined => {
  const parsed = parseDateTime(value, [saveFormat, ...formats]);
  return parsed
    ? new CalendarDateTime(
        parsed.year(),
        parsed.month() + 1,
        parsed.date(),
        parsed.hour(),
        parsed.minute(),
        parsed.second(),
        parsed.millisecond(),
      )
    : undefined;
};

export const toTime = (value: unknown, saveFormat: string, formats: string[]): Time | undefined => {
  const parsed = parseDateTime(value, [saveFormat, ...formats]);
  return parsed
    ? new Time(parsed.hour(), parsed.minute(), parsed.second(), parsed.millisecond())
    : undefined;
};

export const dateValueOutput = (value: DateValue | Time | undefined, saveFormat: string) => {
  if (!value) return determineClearValue('');
  const date =
    'year' in value
      ? dayjs()
          .year(value.year)
          .month(value.month - 1)
          .date(value.day)
          .hour('hour' in value ? value.hour : 0)
          .minute('minute' in value ? value.minute : 0)
          .second('second' in value ? value.second : 0)
          .millisecond('millisecond' in value ? value.millisecond : 0)
      : dayjs()
          .hour(value.hour)
          .minute(value.minute)
          .second(value.second)
          .millisecond(value.millisecond);
  return date.format(saveFormat);
};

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
      schema.enum !== undefined && (schema.type === 'string' || schema.type === undefined),
  );

export const findTextSchema = (schemas: JsonSchema[]) =>
  schemas.find((schema) => schema.type === 'string' && schema.enum === undefined);

export const hasEnumAndText = (schemas: JsonSchema[]): boolean => {
  const enumSchema = findEnumSchema(schemas);
  const stringSchema = findTextSchema(schemas);
  const wrongType = schemas.find((schema) => schema.type && schema.type !== 'string');
  return !!enumSchema && !!stringSchema && !wrongType;
};
