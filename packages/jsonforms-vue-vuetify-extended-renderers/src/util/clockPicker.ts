import { parseDateTime } from '@jsonforms/vue-vuetify';
import type { DateTimeSelection } from './dateTimePickerDraft';
import type { Dayjs } from 'dayjs';
import {
  clockPickerWindow,
  intersectDatePickerBounds,
  isClockSelectionAllowed,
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
  precision?: Dayjs | null,
  current?: Dayjs | null,
) {
  const date = parseDateTime(selection.date, undefined);
  const clock = parseDateTime(selection.time, format);
  if (date && clock) {
    const candidate = combineDateAndClock(date, clock, precision);
    return retainDateTimeOccurrence(candidate, current).format(saveFormat);
  }
}
