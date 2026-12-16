import { isPickerDateAllowed } from '@chobantonov/jsonforms-vue-renderer-common';
import { computed, type Ref } from 'vue';
import { useDate } from 'vuetify';

export type CalendarDateRule = unknown[] | ((date: unknown) => boolean);
export type CalendarBounds = { min?: string; max?: string };

export function useAllowedCalendarDates(getRule: () => CalendarDateRule | undefined) {
  const adapter = useDate();
  return computed(() => {
    const rule = getRule();
    if (typeof rule === 'function') return (date: string) => rule(adapter.date(date));
    if (!rule?.length) return undefined;
    const days = new Set(
      rule.flatMap((value) => {
        if (value == null) return [];
        const date = adapter.date(value);
        return date != null && adapter.isValid(date) ? [adapter.toISO(date)] : [];
      }),
    );
    return (date: string) => days.has(date);
  });
}

export function useCalendarAvailability(
  bounds: Readonly<Ref<CalendarBounds>>,
  getRule: () => CalendarDateRule | undefined,
) {
  const allowedDates = useAllowedCalendarDates(getRule);
  return (date: string) =>
    isPickerDateAllowed(date, bounds.value) && (allowedDates.value?.(date) ?? true);
}
