import {
  clockCalendarBounds,
  datePickerView,
  isClockSelectionAllowed,
  type ClockPickerBounds,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { VueNode } from 'ant-design-vue/es/_util/type';
import { useTranslator } from '@jsonforms/vue';
import type { Dayjs } from 'dayjs';
import { computed, defineComponent, h, nextTick, ref, shallowRef, watch, type Ref } from 'vue';
import DateTimeCalendarPanel from '../components/DateTimeCalendarPanel.vue';
import { useClockPickerDialog, type TemporalOptions } from './temporalPanel';

export function useDateTimeCalendar(
  options: Readonly<Ref<TemporalOptions & { views?: unknown }>>,
  displayFormat: Readonly<Ref<string>>,
  value: Readonly<Ref<Dayjs | null | undefined>>,
  clockBounds: Readonly<Ref<ClockPickerBounds>>,
  onImmediateSelection: (value: Dayjs) => void,
) {
  const view = computed(() => datePickerView(options.value.views, displayFormat.value));
  const date = ref<string>();
  const clock = shallowRef<Dayjs>();
  const translate = useTranslator(true);
  const blocked = computed(() => {
    const selection = dateForClock(clock.value ?? value.value ?? null);
    return !!selection && !selectedDateTimeAllowed(selection);
  });
  const message = computed(() => {
    if (!blocked.value) return undefined;
    const fallback = 'Select a date and time within the allowed range.';
    return translate?.value('dateTime.outOfRange', fallback) ?? fallback;
  });
  watch(value, reset);

  const dialog = useClockPickerDialog(options, blocked, () => {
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
    if (!next || !date.value) return next;
    const [year, month, day] = date.value.split('-').map(Number);
    return next
      .date(1)
      .year(year)
      .month(month - 1)
      .date(day);
  }

  function resolveSelection(next: unknown) {
    if (!date.value || !next || typeof next === 'string') return next;
    return dateForClock(next as Dayjs);
  }

  function selectedDateTimeAllowed(candidate: Dayjs) {
    return isClockSelectionAllowed(
      clockBounds.value,
      candidate.format('HH:mm:ss'),
      candidate.format('YYYY-MM-DD'),
    );
  }

  function reset() {
    date.value = undefined;
    clock.value = undefined;
  }

  function select(value: Dayjs) {
    clock.value = value;
    if (options.value.showActions !== true) onImmediateSelection(value);
  }

  function selectPeriod(selected: string) {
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
