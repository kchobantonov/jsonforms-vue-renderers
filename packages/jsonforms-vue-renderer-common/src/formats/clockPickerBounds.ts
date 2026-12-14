import type { JsonSchema } from '@jsonforms/core';
import { useJsonForms } from '@jsonforms/vue';
import dayjs from 'dayjs';
import { computed, toValue, type MaybeRefOrGetter, type Ref } from 'vue';
import { resolveTemporalLimit } from './datePickerBounds';
import { parseTemporalText } from './temporalDraft';

const day = 86_400_000;
const clockPattern = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d)(\.\d+)?)?$/;
const offsetPattern = /(?:Z|[+-](?:[01]\d|2[0-3]):?[0-5]\d)$/i;
const keywords = [
  ['formatMinimum', 'min', false],
  ['formatExclusiveMinimum', 'min', true],
  ['formatMaximum', 'max', false],
  ['formatExclusiveMaximum', 'max', true],
] as const;

export type ClockPickerMode = 'time' | 'date-time';
export type ClockPickerBounds = {
  min?: number;
  max?: number;
  empty: boolean;
  seconds: boolean;
  mode: ClockPickerMode;
};
type ClockControl = { schema: JsonSchema; path: string };

function clockValue(value: string): number | undefined {
  const match = clockPattern.exec(value);
  if (!match) return;
  const [, hours, minutes, seconds, fraction] = match;
  return (
    (Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds ?? 0)) * 1000 +
    Number(fraction ?? 0) * 1000
  );
}

function dateTimeValue(value: string) {
  const date = value.slice(0, 10);
  const clock = value.slice(11).replace(offsetPattern, '');
  const milliseconds = clockValue(clock);
  if (
    !parseTemporalText(date, 'YYYY-MM-DD') ||
    !/[Tt ]/.test(value[10] ?? '') ||
    milliseconds === undefined
  )
    return undefined;
  // Parse the instant at a whole second and apply the fraction separately.
  // A sub-millisecond bound can still exclude a whole picker second.
  const offset = offsetPattern.exec(value)?.[0] ?? '';
  const plain = clock.slice(0, 5) + (clock.length > 5 ? clock.slice(5, 8) : ':00');
  const parsed = Date.parse(`${date}T${plain}${offset}`);
  return Number.isFinite(parsed) ? parsed + (milliseconds % 1000) : undefined;
}

function roundBoundary(value: number, step: number, side: 'min' | 'max', exclusive: boolean) {
  const unit = value / step;
  if (side === 'min') return (exclusive ? Math.floor(unit) + 1 : Math.ceil(unit)) * step;
  return (exclusive ? Math.ceil(unit) - 1 : Math.floor(unit)) * step;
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
  const format = schema as JsonSchema & Record<string, unknown>;
  for (const [keyword, side, exclusive] of keywords) {
    const raw = resolveTemporalLimit(format[keyword], data, path);
    if (typeof raw !== 'string') continue;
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

export function clockPickerWindow(bounds: ClockPickerBounds, date?: string) {
  const format = bounds.seconds ? 'HH:mm:ss' : 'HH:mm';
  if (bounds.mode === 'time') {
    const toClock = (edge: number | undefined) =>
      edge === undefined || bounds.empty
        ? undefined
        : new Date(edge).toISOString().slice(11, bounds.seconds ? 19 : 16);
    return { min: toClock(bounds.min), max: toClock(bounds.max), empty: bounds.empty };
  }
  const calendar = clockCalendarBounds(bounds);
  if (!date) return { empty: bounds.empty };
  return {
    min: date === calendar.min ? dayjs(bounds.min).format(format) : undefined,
    max: date === calendar.max ? dayjs(bounds.max).format(format) : undefined,
    empty:
      bounds.empty ||
      !!(calendar.min && date < calendar.min) ||
      !!(calendar.max && date > calendar.max),
  };
}

export function isClockSelectionAllowed(bounds: ClockPickerBounds, time: string, date?: string) {
  const value = bounds.mode === 'time' ? clockValue(time) : dateTimeValue(`${date}T${time}`);
  return (
    !bounds.empty &&
    value !== undefined &&
    value >= (bounds.min ?? -Infinity) &&
    value <= (bounds.max ?? Infinity)
  );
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
