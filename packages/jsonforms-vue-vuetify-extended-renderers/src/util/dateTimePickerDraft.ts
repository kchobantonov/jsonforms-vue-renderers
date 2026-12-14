import {
  isClockSelectionAllowed,
  usePendingEdits,
  type ClockPickerBounds,
} from '@chobantonov/jsonforms-vue-renderer-common';
import dayjs from 'dayjs';
import { computed, ref, watch, type Ref } from 'vue';

export type DateTimeSelection = { date: Date | null; time: string | null };

export function dateTimePickerDay(date: Date | null | undefined) {
  return date ? dayjs(date).format('YYYY-MM-DD') : undefined;
}

export function allowsDateTimeSelection(
  bounds: ClockPickerBounds,
  { date, time }: DateTimeSelection,
) {
  return !!date && !!time && isClockSelectionAllowed(bounds, time, dateTimePickerDay(date));
}

type DraftOptions = {
  committed: Readonly<Ref<DateTimeSelection>>;
  bounds: Readonly<Ref<ClockPickerBounds>>;
  active: Readonly<Ref<boolean>>;
  path: () => string;
  commit: (selection: DateTimeSelection) => void;
  onDateChange?: () => void;
  staged?: Readonly<Ref<boolean>>;
};

export function useDateTimePickerDraft(options: DraftOptions) {
  const draft = ref<DateTimeSelection>({ ...options.committed.value });
  const date = computed(() => dateTimePickerDay(draft.value.date));
  const time = computed(() => draft.value.time);
  const changed = computed(
    () =>
      date.value !== dateTimePickerDay(options.committed.value.date) ||
      time.value !== options.committed.value.time,
  );
  const eligible = computed(() => allowsDateTimeSelection(options.bounds.value, draft.value));
  const blocked = computed(() => options.active.value && changed.value && !eligible.value);

  function reset() {
    draft.value = { ...options.committed.value };
  }

  watch([options.committed, options.active, options.path], reset, { flush: 'sync' });
  watch([date, time], ([day], [previousDay]) => {
    if (!options.active.value || !changed.value) return;
    if (day && day !== previousDay) options.onDateChange?.();
    if (eligible.value) options.commit(draft.value);
  });

  usePendingEdits().register({
    cancel: reset,
    isBlocked: () => !options.staged?.value && blocked.value,
  });
  return { draft, blocked, eligible, changed };
}
