import {
  clockCalendarBounds,
  datePickerView,
  isClockSelectionAllowed,
  parseClockPickerDateTime,
  retainDateTimeOccurrence,
  usePendingEdits,
  type ClockPickerBounds,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { VueNode } from 'ant-design-vue/es/_util/type';
import { useTranslator } from '@jsonforms/vue';
import type { Dayjs } from 'dayjs';
import { computed, h, nextTick, ref, shallowRef, watch, type Ref } from 'vue';
import DateTimeCalendarPanel from '../components/DateTimeCalendarPanel.vue';
import { useClockPickerDialog, type TemporalOptions } from './temporalPanel';

export function useDateTimeCalendar(
  options: Readonly<Ref<TemporalOptions & { views?: unknown }>>,
  displayFormat: Readonly<Ref<string>>,
  value: Readonly<Ref<Dayjs | null | undefined>>,
  clockBounds: Readonly<Ref<ClockPickerBounds>>,
  editable: Readonly<Ref<boolean>>,
  onImmediateSelection: (value: Dayjs) => void,
) {
  const view = computed(() => datePickerView(options.value.views, displayFormat.value));
  const date = ref<string>();
  const clock = shallowRef<Dayjs>();
  const translate = useTranslator(true);
  const draftClock = computed(() => clock.value ?? value.value ?? null);
  const selection = computed(() => dateForClock(draftClock.value));
  const nonexistentDraft = computed(() => {
    const current = draftClock.value;
    return !!date.value && !!current && isNonexistentTime(date.value, current);
  });
  const blocked = computed(
    () =>
      nonexistentDraft.value || (!!selection.value && !selectedDateTimeAllowed(selection.value)),
  );
  const pending = computed(
    () =>
      editable.value &&
      options.value.showActions !== true &&
      !!selection.value &&
      selection.value.valueOf() !== value.value?.valueOf(),
  );
  usePendingEdits().register({
    cancel: reset,
    isPending: () => pending.value,
    isBlocked: () => pending.value && blocked.value,
    flush() {
      if (pending.value && !blocked.value && selection.value) onImmediateSelection(selection.value);
    },
  });
  const message = computed(() => {
    if (!blocked.value) return undefined;
    const fallback = 'Select a date and time within the allowed range.';
    return translate?.value('dateTime.outOfRange', fallback) ?? fallback;
  });
  watch(value, reset);

  const dialog = useClockPickerDialog(options, editable, blocked, () => {
    void nextTick(reset);
  });

  function renderPanel(panel: VueNode, renderNativePanel?: (panel: VueNode) => VueNode) {
    const guarded = dialog.renderActions(panel);
    const native = renderNativePanel?.(guarded) ?? guarded;
    return h(
      DateTimeCalendarPanel,
      {
        view: view.value,
        value: date.value ?? value.value?.format('YYYY-MM-DD'),
        bounds: clockCalendarBounds(clockBounds.value),
        message: message.value,
        onSelect: selectPeriod,
      },
      () => native,
    );
  }

  function dateForClock(next: Dayjs | null) {
    if (!next) return next;
    if (!date.value) return retainDateTimeOccurrence(next, value.value);
    const [year, month, day] = date.value.split('-').map(Number);
    const selected = next
      .date(1)
      .year(year)
      .month(month - 1)
      .date(day);
    return retainDateTimeOccurrence(selected, value.value);
  }

  function resolveSelection(next: unknown) {
    if (!next || typeof next === 'string') return next;
    return dateForClock(next as Dayjs);
  }

  function selectedDateTimeAllowed(candidate: Dayjs) {
    return isClockSelectionAllowed(
      clockBounds.value,
      candidate.format('HH:mm:ss'),
      candidate.format('YYYY-MM-DD'),
      candidate,
    );
  }

  function isNonexistentTime(day: string, candidate: Dayjs) {
    return !parseClockPickerDateTime(
      `${day}T${candidate.format('HH:mm:ss')}`,
      'YYYY-MM-DD[T]HH:mm:ss',
      clockBounds.value.offset,
    );
  }

  function preserveSkippedClock(next: Dayjs) {
    const current = draftClock.value;
    if (view.value !== 'day' || !current) return false;
    const day = next.format('YYYY-MM-DD');
    if (day === (date.value ?? current.format('YYYY-MM-DD'))) return false;
    if (!isNonexistentTime(day, current)) {
      date.value = undefined;
      return false;
    }
    // The native picker may have normalized the previous clock time to an hour later.
    date.value = day;
    clock.value = current;
    return true;
  }

  function reset() {
    date.value = undefined;
    clock.value = undefined;
  }

  function select(value: Dayjs) {
    if (!editable.value || preserveSkippedClock(value)) return;
    clock.value = value;
    if (options.value.showActions !== true) onImmediateSelection(value);
  }

  function selectPeriod(selected: string) {
    if (!editable.value) return;
    date.value = selected;
    const current = clock.value ?? value.value;
    if (current && options.value.showActions !== true) onImmediateSelection(current);
  }

  function keydown(event: KeyboardEvent) {
    if (event.key === 'Enter' && blocked.value) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }

  return {
    date,
    nonexistentDraft,
    renderPanel,
    dateForClock,
    resolveSelection,
    reset,
    selectedDateTimeAllowed,
    open: dialog.open,
    openChange: dialog.openChange,
    select,
    keydown,
  };
}
