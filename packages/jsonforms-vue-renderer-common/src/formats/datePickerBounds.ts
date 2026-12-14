import type { JsonSchema } from '@jsonforms/core';
import { useJsonForms } from '@jsonforms/vue';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { computed, type Ref } from 'vue';

dayjs.extend(customParseFormat);

const key = 'YYYY-MM-DD';
const lowerBounds = ['formatMinimum', 'formatExclusiveMinimum'] as const;
const upperBounds = ['formatMaximum', 'formatExclusiveMaximum'] as const;
type BoundKeyword = (typeof lowerBounds)[number] | (typeof upperBounds)[number];
type DateBounds = { min?: string; max?: string };
type DateControl = { path: string; schema: JsonSchema & Partial<Record<BoundKeyword, unknown>> };

function readPath(data: unknown, segments: string[]) {
  for (const part of segments) {
    if (
      data === null ||
      typeof data !== 'object' ||
      !Object.prototype.hasOwnProperty.call(data, part)
    )
      return undefined;
    data = (data as Record<string, unknown>)[part];
  }
  return data;
}

function pointerSegments(pointer: string) {
  return pointer
    .slice(1)
    .split('/')
    .map((part) => part.replace(/~1/g, '/').replace(/~0/g, '~'));
}

export function resolveTemporalLimit(value: unknown, data: unknown, path: string): unknown {
  if (typeof value === 'string') return value;
  if (!value || typeof value !== 'object' || !('$data' in value) || typeof value.$data !== 'string')
    return;
  const pointer = value.$data;
  if (/~(?![01])/.test(pointer)) return;
  if (pointer.startsWith('/')) return readPath(data, pointerSegments(pointer));

  const relative = /^(0|[1-9]\d*)(\/.*)?$/.exec(pointer);
  const segments = path ? path.split('.') : [];
  if (!relative || Number(relative[1]) > segments.length) return;
  const parent = segments.slice(0, segments.length - Number(relative[1]));
  return readPath(data, relative[2] ? parent.concat(pointerSegments(relative[2])) : parent);
}

function boundDates(
  schema: Partial<Record<BoundKeyword, unknown>>,
  keywords: readonly [BoundKeyword, BoundKeyword],
  direction: number,
  data: unknown,
  path: string,
) {
  return keywords
    .flatMap((keyword, index) => {
      const value = resolveTemporalLimit(schema[keyword], data, path);
      if (typeof value !== 'string') return [];
      const date = dayjs(value, key, true);
      return date.isValid() ? [date.add(index * direction, 'day').format(key)] : [];
    })
    .sort();
}

export function resolveDatePickerBounds(
  { schema, path }: DateControl,
  data: unknown,
  restrict: boolean,
): DateBounds {
  if (!restrict) return {};
  const minimums = boundDates(schema, lowerBounds, 1, data, path);
  return {
    min: minimums[minimums.length - 1],
    max: boundDates(schema, upperBounds, -1, data, path)[0],
  };
}

export function isPickerDateAllowed(date: string, bounds: DateBounds): boolean {
  return (!bounds.min || date >= bounds.min) && (!bounds.max || date <= bounds.max);
}

export function intersectDatePickerBounds(
  bounds: DateBounds,
  native: { min?: unknown; max?: unknown },
): DateBounds {
  const min =
    typeof native.min === 'string' && (!bounds.min || native.min > bounds.min)
      ? native.min
      : bounds.min;
  const max =
    typeof native.max === 'string' && (!bounds.max || native.max < bounds.max)
      ? native.max
      : bounds.max;
  return { min, max };
}

export function useDatePickerBounds(
  control: Readonly<Ref<DateControl>>,
  options: Readonly<Ref<{ restrict?: boolean }>>,
) {
  const form = useJsonForms(true);
  return computed(() =>
    resolveDatePickerBounds(control.value, form?.core?.data, options.value.restrict !== false),
  );
}
