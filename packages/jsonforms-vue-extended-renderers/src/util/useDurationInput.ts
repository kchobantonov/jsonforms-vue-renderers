import { useTranslator } from '@jsonforms/vue';
import { computed, mergeProps, ref, useId, watch, type Ref } from 'vue';
import {
  durationCompletions,
  durationComponents,
  durationQuantity,
  emptyDurationParts,
  formatDurationParts,
  parseDuration,
  type DurationParts,
  type DurationUnit,
} from './duration';
import { usePendingEdits } from '@chobantonov/jsonforms-vue-renderer-common';
import { usePickerPermissions, useSchedulePickerInput, useScheduleText } from './pickerPermissions';

type DurationControl = {
  path: string;
  data: unknown;
  enabled: boolean;
  readonly?: boolean;
  visible?: boolean;
  config?: { separateReadonlyFromDisabled?: boolean };
};

export function useDurationInput(
  control: Readonly<Ref<DurationControl>>,
  options: Readonly<
    Ref<{ showActions?: boolean; okLabel?: string; cancelLabel?: string; clearable?: boolean }>
  >,
  commit: (value: string | undefined) => void,
  clearValue: string | undefined,
  expressionInput?: Readonly<Ref<{ $el: HTMLElement } | null>>,
) {
  const translate = useTranslator();
  const open = ref(false);
  const draft = ref<string>();
  const fields = ref<DurationParts>(emptyDurationParts());
  const selectedUnits = ref<readonly DurationUnit[]>(['hours']);
  const weeksOnly = ref(false);
  const changed = ref(false);
  const data = computed(() => control.value.data);
  const { editable, inputDisabled } = usePickerPermissions(control, open, reset, expressionInput);
  const showActions = computed(() => options.value.showActions !== false);
  const input = useScheduleText(
    control,
    editable,
    () => draft.value,
    () => {},
    updateText,
  );
  const text = input.value;
  const canClear = computed(
    () => editable.value && options.value.clearable !== false && !!text.value,
  );
  const invalidText = computed(() => draft.value !== undefined);
  const error = computed(() =>
    invalidText.value
      ? translate.value('duration.invalidText', 'Enter a complete ISO duration.')
      : '',
  );
  const suggestions = computed(() => durationCompletions(text.value));
  const activeUnits = computed<readonly DurationUnit[]>(() =>
    weeksOnly.value ? ['weeks'] : selectedUnits.value,
  );
  const availableUnits = computed(() =>
    weeksOnly.value ? [] : durationComponents.filter((unit) => !selectedUnits.value.includes(unit)),
  );
  const invalidPicker = computed(
    () =>
      open.value &&
      activeUnits.value.some((unit) => durationQuantity(fields.value[unit]) === undefined),
  );
  const okLabel = computed(() => actionLabel(options.value.okLabel ?? 'OK'));
  const cancelLabel = computed(() => actionLabel(options.value.cancelLabel ?? 'Cancel'));
  const pickerLabel = computed(() => translate.value('duration.choose', 'Choose duration'));
  const clearLabel = computed(() => translate.value('duration.clear', 'Clear duration'));
  let written: { value: string | undefined } | undefined;

  function actionLabel(label: string) {
    return translate.value(label, label);
  }

  function reset() {
    input.cancelComposition();
    written = undefined;
    draft.value = undefined;
    changed.value = false;
    open.value = false;
  }

  watch(() => control.value.path, reset, { flush: 'sync' });
  watch(
    data,
    (value) => {
      if (written && Object.is(value, written.value)) written = undefined;
      else reset();
    },
    { flush: 'sync' },
  );
  usePendingEdits().register({
    isBlocked: () => editable.value && (invalidText.value || invalidPicker.value),
    cancel: reset,
  });

  function write(value: string | undefined) {
    input.cancelComposition();
    draft.value = undefined;
    if (Object.is(value, data.value)) return;
    written = { value };
    commit(value);
  }

  function change(value: string | null) {
    if (input.draftText.value !== undefined) return;
    updateText(value);
  }

  function updateText(value: string | null) {
    if (!editable.value) return;
    if (!value || parseDuration(value)) write(value || clearValue);
    else draft.value = value;
  }

  function initializePicker() {
    const parsed = parseDuration(text.value) ?? parseDuration(data.value);
    weeksOnly.value = parsed?.weeksOnly === true;
    selectedUnits.value = parsed?.units.length ? parsed.units : ['hours'];
    const units = weeksOnly.value ? (['weeks'] as const) : durationComponents;
    const nextFields = emptyDurationParts();
    units.forEach((unit, index) => {
      nextFields[unit] = parsed?.parts[index] ?? '0';
    });
    fields.value = nextFields;
    changed.value = false;
  }

  function toggle(next: boolean) {
    if (next && !editable.value) return;
    if (next && !open.value) initializePicker();
    open.value = next;
  }

  function apply() {
    if (!changed.value || invalidPicker.value) return;
    write(formatDurationParts(fields.value, weeksOnly.value));
  }

  function markChanged() {
    changed.value = true;
    if (!showActions.value) apply();
  }

  function updateField(unit: DurationUnit, value: string) {
    if (!editable.value || !open.value || !activeUnits.value.includes(unit)) return;
    if (fields.value[unit] === value) return;
    fields.value[unit] = value;
    markChanged();
  }

  function setWeeks(value: boolean) {
    if (!editable.value || !open.value || value === weeksOnly.value) return;
    weeksOnly.value = value;
    selectedUnits.value = ['hours'];
    fields.value = emptyDurationParts();
    markChanged();
  }

  function addUnit(value: unknown) {
    if (!editable.value || !open.value) return;
    const unit = availableUnits.value.find((candidate) => candidate === value);
    if (unit) {
      selectedUnits.value = durationComponents.filter(
        (candidate) => candidate === unit || selectedUnits.value.includes(candidate),
      );
    }
  }

  function removeUnit(unit: DurationUnit) {
    if (!editable.value || !open.value || activeUnits.value.length <= 1) return;
    if (!selectedUnits.value.includes(unit)) return;
    selectedUnits.value = selectedUnits.value.filter((candidate) => candidate !== unit);
    fields.value[unit] = '0';
    markChanged();
  }

  function confirm() {
    if (!editable.value || !open.value || invalidPicker.value) return;
    apply();
    toggle(false);
  }

  function clear() {
    if (!canClear.value) return;
    open.value = false;
    write(clearValue);
  }

  return {
    text,
    inputEvents: input.events,
    error,
    suggestions,
    editable,
    inputDisabled,
    open,
    showActions,
    activeUnits,
    availableUnits,
    weeksOnly,
    fields,
    invalidPicker,
    okLabel,
    cancelLabel,
    pickerLabel,
    clearLabel,
    canClear,
    change,
    toggle,
    setWeeks,
    addUnit,
    removeUnit,
    updateField,
    confirm,
    clear,
  };
}

export function useDurationField(
  control: Readonly<Ref<DurationControl & { id: string; errors?: string }>>,
  options: Parameters<typeof useDurationInput>[1],
  handleChange: (path: string, value: string | undefined) => void,
  clearValue: string | undefined,
  frameworkProps: () => Record<string, unknown>,
) {
  const { expression, target, inputProps } = useSchedulePickerInput(control, frameworkProps);
  const editor = useDurationInput(
    target,
    options,
    (value) => handleChange(control.value.path, value),
    clearValue,
    expression,
  );
  const suggestionsId = useId();
  const errors = computed(() => editor.error.value || control.value.errors);
  const fieldProps = computed(() =>
    mergeProps(editor.inputEvents, inputProps(editor.inputDisabled.value, !!errors.value), {
      list: suggestionsId,
    }),
  );
  return { editor, inputProps: fieldProps, errors, suggestionsId };
}
