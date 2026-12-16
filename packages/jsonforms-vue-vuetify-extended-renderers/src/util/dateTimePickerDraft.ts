import {
  usePendingEdits,
  type ClockPickerBounds,
} from '@chobantonov/jsonforms-vue-renderer-common';
import dayjs, { type Dayjs } from 'dayjs';
import { computed, ref, watch, type Ref } from 'vue';
import { allowsVuetifyClockSelection, type VuetifyClockOptions } from './clockPicker';

export type DateTimeSelection = { date: Date | null; time: string | null };

export function dateTimePickerDay(date: Date | null | undefined) {
  return date ? dayjs(date).format('YYYY-MM-DD') : undefined;
}

export function dateTimeSelectionGuard(
  bounds: Readonly<Ref<ClockPickerBounds>>,
  allowsDate: (date: string) => boolean,
  getNativeClock: () => VuetifyClockOptions,
  getCurrent: () => Dayjs | null | undefined,
) {
  return ({ date, time }: DateTimeSelection) => {
    const day = dateTimePickerDay(date);
    return (
      !!day &&
      !!time &&
      allowsDate(day) &&
      allowsVuetifyClockSelection(bounds.value, getNativeClock(), time, day, getCurrent())
    );
  };
}

type DraftOptions = {
  committed: Readonly<Ref<DateTimeSelection>>;
  allows: (selection: DateTimeSelection) => boolean;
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
  const eligible = computed(() => options.allows(draft.value));
  const unavailable = computed(() => options.active.value && !eligible.value);
  const immediateDraftPending = computed(
    () => options.active.value && changed.value && !options.staged?.value,
  );
  const showRangeFeedback = computed(
    () => unavailable.value && (changed.value || (!!date.value && !!time.value)),
  );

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
    isPending: () => immediateDraftPending.value,
    isBlocked: () => immediateDraftPending.value && !eligible.value,
    flush() {
      if (immediateDraftPending.value && eligible.value) options.commit(draft.value);
    },
  });
  return { draft, eligible, changed, showRangeFeedback };
}
