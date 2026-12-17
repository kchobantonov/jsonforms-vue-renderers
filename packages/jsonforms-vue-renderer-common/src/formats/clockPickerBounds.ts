import type { JsonSchema } from '@jsonforms/core';
import { useJsonForms } from '@jsonforms/vue';
import dayjs, { type Dayjs } from 'dayjs';
import { computed, toValue, type MaybeRefOrGetter, type Ref } from 'vue';
import { temporalLimits } from './temporalLimits';
import { isPickerDateAllowed } from './datePickerBounds';
import {
  literalClockOffset,
  parseLiteralClockWallTime,
  parseTemporalText,
  retainDateTimeOccurrence,
  storedClockPickerOffset,
  temporalFormatProfiles,
} from './temporalFormats';

const day = 86_400_000;
// Match ajv-formats ordering, including offsets that cross UTC midnight.
const referenceDate = '2020-01-01';
const clockPattern = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d)(\.\d+)?)?$/;
const offsetPattern = /(?:Z|[+-](?:[01]\d|2[0-3]):?[0-5]\d)$/i;
const keywords = {
  formatMinimum: ['min', false],
  formatExclusiveMinimum: ['min', true],
  formatMaximum: ['max', false],
  formatExclusiveMaximum: ['max', true],
} as const;

export type ClockPickerMode = 'time' | 'date-time';
export type ClockPickerBounds = {
  min?: number;
  max?: number;
  empty: boolean;
  seconds: boolean;
  mode: ClockPickerMode;
  millisecond?: number;
  offset?: string;
};
type ClockControl = { schema: JsonSchema; path: string; data?: unknown };
type ClockInstant = { wholeSecond: number; millisecond: number; subMillisecond: boolean };

function clockValue(value: string): ClockInstant | undefined {
  const match = clockPattern.exec(value);
  if (!match) return;
  const [, hours, minutes, seconds, fraction = ''] = match;
  const digits = fraction.slice(1);
  return {
    wholeSecond: (Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds ?? 0)) * 1000,
    millisecond: Number(digits.slice(0, 3).padEnd(3, '0')),
    subMillisecond: /[1-9]/.test(digits.slice(3)),
  };
}

export function parseTimePickerSelection(
  value: string,
  format: string,
  millisecond?: number,
  offset?: string,
) {
  const clock = dayjs.utc(value, format, true);
  if (!clock.isValid()) return;
  const precise = millisecond === undefined ? clock : clock.millisecond(millisecond);
  return offset ? precise : precise.utcOffset(dayjs().utcOffset(), true);
}

function zoneOffset(value: string) {
  const zone = offsetPattern.exec(value)?.[0] ?? '';
  return Date.parse(`${referenceDate}T00:00:00Z`) - Date.parse(`${referenceDate}T00:00:00${zone}`);
}

/** UTC supplies wall-clock arithmetic without browser-local DST normalization. */
export function clockPickerWallTime<T extends Dayjs | null | undefined>(
  value: T,
  offset?: string,
): Dayjs | T {
  return value && offset ? value.utc().add(zoneOffset(offset), 'millisecond') : value;
}

export function readClockPickerValue(
  value: unknown,
  saveFormat: string,
  offset: string | undefined,
  parse: () => Dayjs | null | undefined,
) {
  const literal = offset ? parseLiteralClockWallTime(value, saveFormat) : undefined;
  return literal ?? clockPickerWallTime(parse(), offset);
}

export function parseClockPickerDateTime(value: string, format: string, offset?: string) {
  if (!offset) return parseTemporalText(value, format);
  const wall = dayjs.utc(value, format, true);
  return wall.isValid() ? wall : undefined;
}

function timeBoundary(value: string, pickerOffset: number) {
  const clock = clockValue(value.replace(offsetPattern, ''));
  if (clock) {
    return { ...clock, wholeSecond: clock.wholeSecond - zoneOffset(value) + pickerOffset };
  }
}

function dateTimeValue(value: string) {
  const date = value.slice(0, 10);
  const clock = value.slice(11).replace(offsetPattern, '');
  const clockInstant = clockValue(clock);
  if (!clockInstant || !/[Tt ]/.test(value[10] ?? '')) return;
  const offset = offsetPattern.exec(value)?.[0] ?? '';
  const plain = clock.slice(0, 5) + (clock.length > 5 ? clock.slice(5, 8) : ':00');
  const wholeSecond = dateTimeSecond(date, plain, offset);
  if (wholeSecond !== undefined) return { ...clockInstant, wholeSecond };
}

function dateTimeSecond(date: string, clock: string, offset: string) {
  if (!offset) {
    // Strict parsing rejects wall times skipped by the local clock.
    return parseTemporalText(`${date}T${clock}`, 'YYYY-MM-DD[T]HH:mm:ss')?.valueOf();
  }
  if (!dayjs.utc(date, 'YYYY-MM-DD', true).isValid()) return;
  const instant = Date.parse(`${date}T${clock}${offset}`);
  if (Number.isFinite(instant)) return instant;
}

function roundBoundary(
  { wholeSecond, millisecond, subMillisecond }: ClockInstant,
  step: number,
  side: 'min' | 'max',
  exclusive: boolean,
  retained: number,
) {
  // Native pickers address minutes or seconds. Their emitted values can
  // retain a fixed millisecond from the stored value.
  const shifted = wholeSecond + millisecond - retained;
  const floor = Math.floor(shifted / step) * step;
  const onStep = floor === shifted && !subMillisecond;
  if (side === 'min') return !onStep || exclusive ? floor + step : floor;
  return onStep && exclusive ? floor - step : floor;
}

function tighterEdge(side: 'min' | 'max', edge: number, current = edge) {
  return side === 'min' ? Math.max(current, edge) : Math.min(current, edge);
}

function isEmptyRange({ mode, min, max }: ClockPickerBounds) {
  if ((min ?? -Infinity) > (max ?? Infinity)) return true;
  return mode === 'time' && ((min ?? 0) >= day || (max ?? day) < 0);
}

export function resolveClockPickerBounds(
  { schema, path }: ClockControl,
  data: unknown,
  mode: ClockPickerMode,
  seconds: boolean,
  restrict: boolean,
  timeSaveFormat: string = temporalFormatProfiles.time.defaultSave,
  millisecond = 0,
  offset = literalClockOffset(timeSaveFormat),
): ClockPickerBounds {
  const bounds: ClockPickerBounds = { mode, seconds, empty: false, offset };
  if (millisecond) bounds.millisecond = millisecond;
  if (!restrict) return bounds;
  const step = seconds ? 1000 : 60_000;
  const pickerOffset = mode === 'time' ? zoneOffset(offset ?? dayjs().format(timeSaveFormat)) : 0;
  for (const [keyword, raw] of temporalLimits(schema, data, path)) {
    const [side, exclusive] = keywords[keyword];
    const value = mode === 'time' ? timeBoundary(raw, pickerOffset) : dateTimeValue(raw);
    if (value === undefined) continue;
    bounds[side] = tighterEdge(
      side,
      roundBoundary(value, step, side, exclusive, millisecond),
      bounds[side],
    );
  }
  bounds.empty = isEmptyRange(bounds);
  return bounds;
}

function formatClockEdge(edge: number | undefined, format: string, offset?: string) {
  if (edge !== undefined) return clockPickerWallTime(dayjs(edge), offset).format(format);
}

export function clockCalendarBounds(bounds: ClockPickerBounds) {
  return {
    min: formatClockEdge(bounds.min, 'YYYY-MM-DD', bounds.offset),
    max: formatClockEdge(bounds.max, 'YYYY-MM-DD', bounds.offset),
  };
}

function wallClockWindow({ min, max, seconds, empty }: ClockPickerBounds) {
  const toClock = (edge: number | undefined) =>
    edge === undefined || empty || edge < 0 || edge >= day
      ? undefined
      : new Date(edge).toISOString().slice(11, seconds ? 19 : 16);
  return { min: toClock(min), max: toClock(max), empty };
}

export function clockPickerWindow(
  bounds: ClockPickerBounds,
  date?: string,
): { min?: string; max?: string; empty: boolean } {
  if (bounds.mode === 'time') return wallClockWindow(bounds);
  if (!date || bounds.empty) return { empty: bounds.empty };
  const calendar = clockCalendarBounds(bounds);
  const format = bounds.seconds ? 'HH:mm:ss' : 'HH:mm';
  return {
    min: date === calendar.min ? formatClockEdge(bounds.min, format, bounds.offset) : undefined,
    max: date === calendar.max ? formatClockEdge(bounds.max, format, bounds.offset) : undefined,
    empty: !isPickerDateAllowed(date, calendar),
  };
}

export function isClockSelectionAllowed(
  bounds: ClockPickerBounds,
  time: string,
  date?: string,
  current?: Dayjs | null,
) {
  if (bounds.empty) return false;
  const value =
    bounds.mode === 'time'
      ? clockValue(time)
      : dateTimeSelectionValue(`${date}T${time}`, current, bounds.offset);
  if (!value) return false;
  const instant = value.wholeSecond + value.millisecond;
  const maximum = bounds.max ?? Infinity;
  return (
    instant >= (bounds.min ?? -Infinity) &&
    (instant === maximum ? !value.subMillisecond : instant < maximum)
  );
}

function dateTimeSelectionValue(text: string, current?: Dayjs | null, offset?: string) {
  const value = dateTimeValue(text + (offset ?? ''));
  if (!value || !current || offset) return value;
  return {
    ...value,
    wholeSecond: retainDateTimeOccurrence(dayjs(value.wholeSecond), current).valueOf(),
  };
}

export function useClockPickerBounds(
  control: Readonly<Ref<ClockControl>>,
  options: Readonly<Ref<{ restrict?: boolean; timeSaveFormat?: string }>>,
  mode: MaybeRefOrGetter<ClockPickerMode>,
  seconds: MaybeRefOrGetter<boolean>,
  saveFormat: MaybeRefOrGetter<string | undefined> = () => options.value.timeSaveFormat,
  displayFormat?: MaybeRefOrGetter<string>,
) {
  const form = useJsonForms(true);
  return computed(() => {
    const kind = toValue(mode);
    const format = toValue(saveFormat) ?? temporalFormatProfiles[kind].defaultSave;
    return resolveClockPickerBounds(
      control.value,
      form?.core?.data,
      kind,
      toValue(seconds),
      options.value.restrict !== false,
      format,
      storedClockMillisecond(control.value.data, format, kind),
      storedClockPickerOffset(control.value.data, toValue(displayFormat) ?? '', format, kind),
    );
  });
}

function storedClockMillisecond(value: unknown, format: string, mode: ClockPickerMode) {
  if (typeof value !== 'string' || !format.replace(/\[[^\]]*\]/g, '').includes('SSS')) return 0;
  for (const candidate of [format, ...temporalFormatProfiles[mode].formats]) {
    const parsed =
      parseLiteralClockWallTime(value, candidate) ?? parseTemporalText(value, candidate);
    if (parsed) return parsed.millisecond();
  }
  return 0;
}
