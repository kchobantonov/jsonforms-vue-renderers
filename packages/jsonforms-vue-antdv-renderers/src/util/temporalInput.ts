import {
  useTemporalInputMask,
  datePickerView,
  formatCalendarPeriodDate,
  isControlEditable,
  useDatePickerBounds,
  useTemporalDraft,
  expandLocaleFormat,
  parseTimePickerSelection,
  readClockPickerValue,
  formatClockPickerValue,
  storedClockPickerOffset,
  temporalFormatProfiles,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { JsonSchema } from '@jsonforms/core';
import dayjs, { type Dayjs } from 'dayjs';
import utc from 'dayjs/plugin/utc';
import { computed, h, mergeProps, type Ref, type VNode } from 'vue';
import { pickerOutput, pickerValue } from '../controls/common';
import { useAntdvClockPicker } from './clockPicker';
import { normalizeDatePickerSelection, useDatePickerSelection } from './datePickerSelection';
import { useDateTimeCalendar } from './dateTimeCalendar';
import { useTimePickerSelection } from './temporalPanel';

dayjs.extend(utc);

type Target = {
  schema: JsonSchema;
  path: string;
  data?: unknown;
  errors?: string;
  enabled: boolean;
  readonly: boolean;
};

type Profile = (typeof temporalFormatProfiles)[keyof typeof temporalFormatProfiles];
type TemporalOptions = Partial<Record<Profile['display'] | Profile['save'], string>> & {
  ampm?: boolean;
  mask?: boolean;
  restrict?: boolean;
  views?: unknown;
  showActions?: boolean;
  cancelLabel?: string;
  okLabel?: string;
};
type NativeOptions = Parameters<typeof useAntdvClockPicker>[4];

function useAntdvTemporalInput(
  target: Readonly<Ref<Target>>,
  options: Readonly<Ref<TemporalOptions>>,
  mode: keyof typeof temporalFormatProfiles,
  clearValue: string | undefined,
  onChange: (value: string | undefined) => void,
) {
  const profile = temporalFormatProfiles[mode];
  const format = computed(() =>
    expandLocaleFormat(options.value[profile.display] ?? profile.defaultDisplay),
  );
  const saveFormat = computed(() => options.value[profile.save] ?? profile.defaultSave);
  const data = computed(() => target.value.data);
  const pickerOffset = computed(() =>
    mode === 'date'
      ? undefined
      : storedClockPickerOffset(data.value, format.value, saveFormat.value, mode),
  );
  const value = computed(() => {
    const offset = pickerOffset.value;
    const wall = readClockPickerValue(data.value, saveFormat.value, offset, () =>
      pickerValue(data.value, format.value, saveFormat.value, profile.formats),
    );
    // The calendar expects the Day.js instance with Ant Design Vue's date plugins.
    return offset && wall ? dayjs(wall.toDate()).utc() : wall;
  });
  const editable = computed(() => isControlEditable(target.value));
  function commit(value: string | undefined) {
    const next = value ?? clearValue;
    if (editable.value && !Object.is(next, target.value.data)) onChange(next);
  }
  const draft = useTemporalDraft({
    value: () => target.value.data,
    schemaFormat: () => target.value.schema.format,
    displayValue: () => value.value?.format(format.value) ?? '',
    path: () => target.value.path,
    editable: () => editable.value,
    inputFormat: useTemporalInputMask(
      () => format.value,
      () => options.value.mask !== false,
    ),
    mode: () => mode,
    displayFormat: () => format.value,
    saveFormat: () => saveFormat.value,
    onChange: commit,
  });
  const invalid = computed(() => !!(draft.error.value || target.value.errors));

  function inputRender(
    native: Record<string, unknown>,
    render?: (props: Record<string, unknown>) => VNode,
  ) {
    const props = mergeProps(native, draft.inputEvents, {
      value: draft.inputOverride.value ?? native.value,
      'aria-invalid': invalid.value ? 'true' : native['aria-invalid'],
    });
    props.onInput = (event: Event) => {
      if (!editable.value) return;
      const input = event.target as HTMLInputElement;
      draft.change(input.value);
      if (!draft.error.value && typeof native.onInput === 'function') native.onInput(event);
    };
    return render ? render(props) : h('input', props);
  }

  const canClearInput = computed(() => {
    const current = draft.inputOverride.value ?? target.value.data;
    return editable.value && current != null && current !== '';
  });

  function commitPickerSelection(value: unknown, millisecond?: number) {
    draft.discard();
    if (mode === 'time' && dayjs.isDayjs(value)) {
      const clockFormat = 'HH:mm:ss.SSS';
      const selection = parseTimePickerSelection(
        value.format(clockFormat),
        clockFormat,
        millisecond,
        pickerOffset.value,
      );
      if (selection)
        commit(formatClockPickerValue(selection, saveFormat.value, pickerOffset.value));
      return;
    }
    const candidate =
      millisecond !== undefined && dayjs.isDayjs(value) && millisecond !== value.millisecond()
        ? value.add(millisecond - value.millisecond(), 'millisecond')
        : value;
    if (pickerOffset.value && dayjs.isDayjs(candidate)) {
      commit(formatClockPickerValue(candidate, saveFormat.value, pickerOffset.value));
    } else {
      commit(pickerOutput(candidate, saveFormat.value, clearValue));
    }
  }

  return {
    format,
    saveFormat,
    value,
    inputRender,
    inputError: draft.error,
    commitPickerSelection,
    canClearInput,
    editable,
  };
}

export function useAntdvDateInput(
  target: Readonly<Ref<Target>>,
  options: Readonly<Ref<TemporalOptions>>,
  native: NativeOptions,
  clearValue: string | undefined,
  onChange: (value: string | undefined) => void,
) {
  const input = useAntdvTemporalInput(target, options, 'date', clearValue, onChange);
  const picker = computed(() => {
    const view = datePickerView(options.value.views, input.format.value);
    return view === 'day' ? 'date' : view;
  });
  const bounds = useDatePickerBounds(target, options);
  function isDateDisabled(date: Dayjs) {
    return (
      !formatCalendarPeriodDate(date, picker.value, bounds.value) ||
      native().disabledDate?.(date) === true
    );
  }
  function change(next: Dayjs | string | null) {
    const selected = normalizeDatePickerSelection(next, picker.value, bounds.value);
    if (selected !== undefined) input.commitPickerSelection(selected);
  }
  const selection = useDatePickerSelection(
    options,
    input.value,
    input.editable,
    change,
    (next) => !isDateDisabled(typeof next === 'string' ? dayjs(next) : next),
  );
  return { ...input, picker, selection, isDateDisabled };
}

export function useAntdvTimeInput(
  target: Readonly<Ref<Target>>,
  options: Readonly<Ref<TemporalOptions>>,
  native: NativeOptions,
  clearValue: string | undefined,
  onChange: (value: string | undefined) => void,
) {
  const input = useAntdvTemporalInput(target, options, 'time', clearValue, onChange);
  const clock = useAntdvClockPicker(
    target,
    options,
    input.format,
    'time',
    native,
    input.saveFormat,
  );
  const selection = useTimePickerSelection(options, clock.bounds, input.editable, change);
  function change(next: unknown) {
    if (next && typeof next !== 'string' && !selection.allows(next as Dayjs)) return;
    input.commitPickerSelection(next, clock.bounds.value.millisecond ?? 0);
  }
  return { ...input, ...clock, selection, change };
}

export function useAntdvDateTimeInput(
  target: Readonly<Ref<Target>>,
  options: Readonly<Ref<TemporalOptions>>,
  native: NativeOptions,
  clearValue: string | undefined,
  onChange: (value: string | undefined) => void,
) {
  const input = useAntdvTemporalInput(target, options, 'date-time', clearValue, onChange);
  const clock = useAntdvClockPicker(
    target,
    options,
    input.format,
    'date-time',
    native,
    input.saveFormat,
  );
  const calendar = useDateTimeCalendar(
    options,
    input.format,
    input.value,
    clock.bounds,
    input.editable,
    change,
  );
  function change(next: unknown) {
    if (next && typeof next !== 'string' && calendar.nonexistentDraft.value) return;
    const value = calendar.resolveSelection(next);
    if (value && typeof value !== 'string' && !calendar.selectedDateTimeAllowed(value as Dayjs))
      return;
    calendar.reset();
    input.commitPickerSelection(value, clock.bounds.value.millisecond ?? 0);
  }
  function confirmCalendar(next: unknown) {
    if (calendar.date.value) change(next);
  }
  function inputRender(
    native: Record<string, unknown>,
    render?: (props: Record<string, unknown>) => VNode,
  ) {
    const props = calendar.nonexistentDraft.value
      ? { ...native, value: input.value.value?.format(input.format.value) ?? '' }
      : native;
    return input.inputRender(props, render);
  }
  return { ...input, ...clock, calendar, change, confirmCalendar, inputRender };
}
