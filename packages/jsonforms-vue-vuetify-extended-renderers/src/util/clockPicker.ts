import { parseDateTime } from '@jsonforms/vue-vuetify';
import type { DateTimeSelection } from './dateTimePickerDraft';
import type { Dayjs } from 'dayjs';
import {
  clockPickerWindow,
  formatClockPickerValue,
  intersectDatePickerBounds,
  isClockSelectionAllowed,
  parseTimePickerSelection,
  parseClockPickerDateTime,
  retainDateTimeOccurrence,
  type ClockPickerBounds,
} from '@chobantonov/jsonforms-vue-renderer-common';

export type VuetifyClockRules = {
  allowedHours?: number[] | ((value: number) => boolean);
  allowedMinutes?: number[] | ((value: number) => boolean);
  allowedSeconds?: number[] | ((value: number) => boolean);
};

export type VuetifyClockOptions = VuetifyClockRules & { min?: unknown; max?: unknown };

export function readClockParts(value: string) {
  const [hours = 0, minutes = 0, seconds = 0] = value.split(':').map(Number);
  return { hours, minutes, seconds };
}

function clockSeconds(value: string) {
  const { hours, minutes, seconds } = readClockParts(value);
  return hours * 3600 + minutes * 60 + seconds;
}

function allowsPart(rule: unknown, value: number) {
  if (Array.isArray(rule)) return rule.includes(value);
  return typeof rule !== 'function' || Boolean(rule(value));
}

export function vuetifyClockAllows(value: string, options: VuetifyClockOptions) {
  const position = clockSeconds(value);
  if (typeof options.min === 'string' && position < clockSeconds(options.min)) return false;
  if (typeof options.max === 'string' && position > clockSeconds(options.max)) return false;
  const { hours, minutes, seconds } = readClockParts(value);
  return (
    allowsPart(options.allowedHours, hours) &&
    allowsPart(options.allowedMinutes, minutes) &&
    (value.length < 8 || allowsPart(options.allowedSeconds, seconds))
  );
}

export function vuetifyClockWindow(
  bounds: ClockPickerBounds,
  native: { min?: unknown; max?: unknown },
  date?: string,
) {
  const window = clockPickerWindow(bounds, date);
  // VTimePicker uses ordered min/max strings to validate all three columns.
  if (window.empty) return { min: '23:59:59', max: '00:00:00' };
  return intersectDatePickerBounds(window, native);
}

export function allowsVuetifyClockSelection(
  bounds: ClockPickerBounds,
  native: VuetifyClockOptions,
  time: string,
  date?: string,
  current?: Dayjs | null,
) {
  return isClockSelectionAllowed(bounds, time, date, current) && vuetifyClockAllows(time, native);
}

export function parseAllowedClockSelection(
  value: string | null,
  format: string,
  allows: (value: string) => boolean,
  millisecond: number,
  offset?: string,
) {
  return value && allows(value)
    ? parseTimePickerSelection(value, format, millisecond, offset)
    : undefined;
}

export function combineDateAndClock(date: Dayjs, time: Dayjs | null, precision?: Dayjs | null) {
  if (!time) return date;
  const fine = precision ?? time;
  return date
    .hour(time.hour())
    .minute(time.minute())
    .second(fine.second())
    .millisecond(fine.millisecond());
}

export function serializeDateTimePickerSelection(
  selection: DateTimeSelection,
  format: string,
  saveFormat: string,
  current?: Dayjs | null,
  retainPrecision = false,
  millisecond = 0,
  offset?: string,
) {
  if (offset) {
    return serializeOffsetDateTime(
      selection,
      format,
      saveFormat,
      offset,
      millisecond,
      retainPrecision ? current : undefined,
    );
  }
  const date = parseDateTime(selection.date, undefined);
  const clock = parseDateTime(selection.time, format);
  if (date && clock) {
    const candidate = combineDateAndClock(
      date,
      clock,
      retainPrecision ? current : undefined,
    ).millisecond(millisecond);
    return retainDateTimeOccurrence(candidate, current).format(saveFormat);
  }
}

function serializeOffsetDateTime(
  selection: DateTimeSelection,
  format: string,
  saveFormat: string,
  offset: string,
  millisecond: number,
  precision?: Dayjs | null,
) {
  const day = parseDateTime(selection.date, undefined)?.format('YYYY-MM-DD');
  const candidate = parseClockPickerDateTime(
    `${day}T${selection.time}`,
    `YYYY-MM-DD[T]${format}`,
    offset,
  );
  if (!candidate) return;
  const clock = precision ? candidate.second(precision.second()) : candidate;
  return formatClockPickerValue(clock.millisecond(millisecond), saveFormat, offset);
}
