import { useTranslator } from '@jsonforms/vue';
import { computed, ref, watch, type Ref } from 'vue';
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

type DurationControl = {
  path: string;
  data: unknown;
  enabled: boolean;
  readonly?: boolean;
  visible?: boolean;
};

export function useDurationInput(
  control: Readonly<Ref<DurationControl>>,
  options: Readonly<
    Ref<{ showActions?: boolean; okLabel?: string; cancelLabel?: string; clearable?: boolean }>
  >,
  commit: (value: string | undefined) => void,
  clearValue: string | undefined,
) {
  const translate = useTranslator();
  const open = ref(false);
  const draft = ref<string>();
  const fields = ref<DurationParts>(emptyDurationParts());
  const weeksOnly = ref(false);
  const changed = ref(false);
  const data = computed(() => control.value.data);
  const editable = computed(
    () => control.value.enabled && !control.value.readonly && control.value.visible !== false,
  );
  const showActions = computed(() => options.value.showActions !== false);
  const text = computed(() => draft.value ?? (typeof data.value === 'string' ? data.value : ''));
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
    weeksOnly.value ? ['weeks'] : durationComponents,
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
    written = undefined;
    draft.value = undefined;
    open.value = false;
  }

  watch([() => control.value.path, editable], reset);
  watch(data, (value) => {
    if (written && Object.is(value, written.value)) written = undefined;
    else reset();
  });
  usePendingEdits().register({
    isBlocked: () => editable.value && (invalidText.value || invalidPicker.value),
    cancel: reset,
  });

  function write(value: string | undefined) {
    draft.value = undefined;
    if (Object.is(value, data.value)) return;
    written = { value };
    commit(value);
  }

  function change(value: string | null) {
    if (!editable.value) return;
    if (!value || parseDuration(value)) write(value || clearValue);
    else draft.value = value;
  }

  function toggle(next: boolean) {
    if (next && !editable.value) return;
    if (next && !open.value) {
      const parsed = parseDuration(text.value) ?? parseDuration(data.value);
      weeksOnly.value = parsed?.weeksOnly === true;
      fields.value = emptyDurationParts();
      activeUnits.value.forEach((unit, index) => {
        fields.value[unit] = parsed?.parts[index] ?? '0';
      });
      changed.value = false;
    }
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
    if (!editable.value || !open.value || fields.value[unit] === value) return;
    fields.value[unit] = value;
    markChanged();
  }

  function setWeeks(value: boolean) {
    if (!editable.value || !open.value || value === weeksOnly.value) return;
    weeksOnly.value = value;
    fields.value = emptyDurationParts();
    markChanged();
  }

  function confirm() {
    if (!editable.value || invalidPicker.value) return;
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
    error,
    suggestions,
    editable,
    open,
    showActions,
    activeUnits,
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
    updateField,
    confirm,
    clear,
  };
}
