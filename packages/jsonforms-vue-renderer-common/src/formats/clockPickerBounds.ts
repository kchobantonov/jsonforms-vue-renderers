import type { JsonSchema } from '@jsonforms/core';
import { useJsonForms } from '@jsonforms/vue';
import dayjs, { type Dayjs } from 'dayjs';
import { computed, toValue, type MaybeRefOrGetter, type Ref } from 'vue';
import { temporalLimits } from './temporalLimits';
import { isPickerDateAllowed } from './datePickerBounds';
import { parseTemporalText, retainDateTimeOccurrence } from './temporalFormats';

const day = 86_400_000;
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
};
type ClockControl = { schema: JsonSchema; path: string };
type ClockInstant = { wholeSecond: number; hasFraction: boolean };

function clockValue(value: string): ClockInstant | undefined {
  const match = clockPattern.exec(value);
  if (!match) return;
  const [, hours, minutes, seconds, fraction] = match;
  return {
    wholeSecond: (Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds ?? 0)) * 1000,
    // The picker only offers whole seconds or minutes. Avoid rounding a fraction onto either adjacent second.
    hasFraction: /[1-9]/.test(fraction ?? ''),
  };
}

function dateTimeValue(value: string) {
  const date = value.slice(0, 10);
  const clock = value.slice(11).replace(offsetPattern, '');
  const clockInstant = clockValue(clock);
  if (!clockInstant || !/[Tt ]/.test(value[10] ?? '')) return;
  const offset = offsetPattern.exec(value)?.[0] ?? '';
  const plain = clock.slice(0, 5) + (clock.length > 5 ? clock.slice(5, 8) : ':00');
  const wholeSecond = dateTimeSecond(date, plain, offset);
  if (wholeSecond !== undefined) return { wholeSecond, hasFraction: clockInstant.hasFraction };
}

function dateTimeSecond(date: string, clock: string, offset: string) {
  if (!offset) {
    // Strict parsing rejects wall times skipped by the local clock.
    return parseTemporalText(`${date}T${clock}`, 'YYYY-MM-DD[T]HH:mm:ss')?.valueOf();
  }
  if (!parseTemporalText(date, 'YYYY-MM-DD')) return;
  const instant = Date.parse(`${date}T${clock}${offset}`);
  if (Number.isFinite(instant)) return instant;
}

function roundBoundary(
  { wholeSecond, hasFraction }: ClockInstant,
  step: number,
  side: 'min' | 'max',
  exclusive: boolean,
) {
  const floor = Math.floor(wholeSecond / step) * step;
  const onStep = floor === wholeSecond && !hasFraction;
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
): ClockPickerBounds {
  const bounds: ClockPickerBounds = { mode, seconds, empty: false };
  if (!restrict) return bounds;
  const step = seconds ? 1000 : 60_000;
  for (const [keyword, raw] of temporalLimits(schema, data, path)) {
    const [side, exclusive] = keywords[keyword];
    const value = mode === 'time' ? clockValue(raw.replace(offsetPattern, '')) : dateTimeValue(raw);
    if (value === undefined) continue;
    bounds[side] = tighterEdge(side, roundBoundary(value, step, side, exclusive), bounds[side]);
  }
  bounds.empty = isEmptyRange(bounds);
  return bounds;
}

export function clockCalendarBounds(bounds: ClockPickerBounds) {
  return {
    min: bounds.min === undefined ? undefined : dayjs(bounds.min).format('YYYY-MM-DD'),
    max: bounds.max === undefined ? undefined : dayjs(bounds.max).format('YYYY-MM-DD'),
  };
}

function wallClockWindow({ min, max, seconds, empty }: ClockPickerBounds) {
  const toClock = (edge: number | undefined) =>
    edge === undefined || empty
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
    min: date === calendar.min ? dayjs(bounds.min).format(format) : undefined,
    max: date === calendar.max ? dayjs(bounds.max).format(format) : undefined,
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
    bounds.mode === 'time' ? clockValue(time) : dateTimeSelectionValue(`${date}T${time}`, current);
  if (!value) return false;
  const { wholeSecond, hasFraction } = value;
  const maximum = bounds.max ?? Infinity;
  return (
    wholeSecond >= (bounds.min ?? -Infinity) &&
    (wholeSecond < maximum || (wholeSecond === maximum && !hasFraction))
  );
}

function dateTimeSelectionValue(text: string, current?: Dayjs | null) {
  const value = dateTimeValue(text);
  if (!value || !current) return value;
  return {
    ...value,
    wholeSecond: retainDateTimeOccurrence(dayjs(value.wholeSecond), current).valueOf(),
  };
}

export function useClockPickerBounds(
  control: Readonly<Ref<ClockControl>>,
  options: Readonly<Ref<{ restrict?: boolean }>>,
  mode: MaybeRefOrGetter<ClockPickerMode>,
  seconds: MaybeRefOrGetter<boolean>,
) {
  const form = useJsonForms(true);
  return computed(() =>
    resolveClockPickerBounds(
      control.value,
      form?.core?.data,
      toValue(mode),
      toValue(seconds),
      options.value.restrict !== false,
    ),
  );
}
