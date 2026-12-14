import type { JsonSchema } from '@jsonforms/core';
import { useJsonForms } from '@jsonforms/vue';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { computed, type Ref } from 'vue';
import { temporalLimits, type TemporalLimitKeyword } from './temporalLimits';
export { resolveTemporalLimit } from './temporalLimits';

dayjs.extend(customParseFormat);

const key = 'YYYY-MM-DD';
const lowerBounds = ['formatMinimum', 'formatExclusiveMinimum'] as const;
const upperBounds = ['formatMaximum', 'formatExclusiveMaximum'] as const;
type DateBounds = { min?: string; max?: string };
type DateControl = { path: string; schema: JsonSchema };

function boundDates(
  limits: ReturnType<typeof temporalLimits>,
  [inclusive, exclusive]: readonly [TemporalLimitKeyword, TemporalLimitKeyword],
  direction: number,
) {
  return limits
    .flatMap(([keyword, value]) => {
      if (keyword !== inclusive && keyword !== exclusive) return [];
      const date = dayjs(value, key, true);
      const offset = keyword === exclusive ? direction : 0;
      return date.isValid() ? [date.add(offset, 'day').format(key)] : [];
    })
    .sort();
}

export function resolveDatePickerBounds(
  { schema, path }: DateControl,
  data: unknown,
  restrict: boolean,
): DateBounds {
  if (!restrict) return {};
  const limits = temporalLimits(schema, data, path);
  const minimums = boundDates(limits, lowerBounds, 1);
  return {
    min: minimums[minimums.length - 1],
    max: boundDates(limits, upperBounds, -1)[0],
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
