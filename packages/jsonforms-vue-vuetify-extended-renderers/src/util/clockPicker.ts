import { parseDateTime } from '@jsonforms/vue-vuetify';
import type { DateTimeSelection } from './dateTimePickerDraft';
import type { Dayjs } from 'dayjs';
import {
  clockPickerWindow,
  intersectDatePickerBounds,
  type ClockPickerBounds,
} from '@chobantonov/jsonforms-vue-renderer-common';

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
) {
  const date = parseDateTime(selection.date, undefined);
  const clock = parseDateTime(selection.time, format);
  if (date && clock) return combineDateAndClock(date, clock, precision).format(saveFormat);
}
