import { useTranslator } from '@jsonforms/vue';
import type { JsonSchema } from '@jsonforms/core';
import { computed, reactive, ref, watch, type Ref } from 'vue';
import { parseColor, resolveColorSaveFormat, serializeColor, type RgbaColor } from '../core/color';
import {
  displayImported,
  isReadonlyInputDisabled,
  usePendingEdits,
  useTableCellLabel,
  useTextInput,
} from '@chobantonov/jsonforms-vue-renderer-common';

type ColorTarget = {
  path: string;
  data: unknown;
  schema?: JsonSchema;
  enabled: boolean;
  readonly?: boolean;
  required?: boolean;
  errors?: string;
  visible?: boolean;
  config?: { separateReadonlyFromDisabled?: boolean };
};
type ColorOptions = {
  colorSaveFormat?: unknown;
  colorTextEntry?: boolean;
  focus?: boolean;
  placeholder?: string;
};
const placeholders = { hex: '#RRGGBB', hex3: '#RGB', rgb: 'rgb(r, g, b)', hsb: 'hsb(h, s%, b%)' };

export function useColorCellInput(...args: Parameters<typeof useColorInput>) {
  const [target] = args;
  const tableCellLabel = useTableCellLabel();
  const label = computed(() => tableCellLabel() ?? target.value.schema?.title);
  return { ...useColorInput(...args), label };
}

export function useColorInput(
  target: Readonly<Ref<ColorTarget>>,
  options: Readonly<Ref<ColorOptions & { jsonformsExtended?: ColorOptions }>>,
  commit: (value: string | undefined) => void,
  clearValue: string | undefined,
) {
  const t = useTranslator();
  const format = computed(() =>
    resolveColorSaveFormat(
      options.value.colorSaveFormat ?? options.value.jsonformsExtended?.colorSaveFormat,
    ),
  );
  const textEntry = computed(
    () =>
      (options.value.colorTextEntry ?? options.value.jsonformsExtended?.colorTextEntry) !== false,
  );
  const requestFocus = options.value.focus === true && target.value.visible !== false;
  const focusText = requestFocus && textEntry.value;
  const focusPicker = requestFocus && !textEntry.value;
  const inputDisabled = computed(() =>
    isReadonlyInputDisabled({ ...target.value, readonly: target.value.readonly === true }),
  );
  const inspectPicker = computed(
    () => !textEntry.value && target.value.readonly && !inputDisabled.value,
  );
  const readonlyValue = computed(() => {
    if (!inspectPicker.value) return;
    const { data } = target.value;
    return data === undefined ? '' : displayImported(data);
  });
  const editable = computed(
    () => target.value.enabled && !target.value.readonly && target.value.visible !== false,
  );
  const draft = ref<string>();
  const refusedAlpha = ref(false);
  const storedText = computed(() =>
    typeof target.value.data === 'string' ? target.value.data : '',
  );
  const text = computed(() => draft.value ?? storedText.value);
  const input = useTextInput(
    computed(() => ({
      ...target.value,
      schema: target.value.schema ?? {},
      readonly: !editable.value,
    })),
    ref({}),
    flush,
    changeText,
    undefined,
    draft,
  );
  const color = computed(() => parseColor(text.value));
  const cannotStoreAlpha = computed(
    () => !!color.value && format.value === 'hex3' && color.value.a < 1,
  );
  const error = computed(() => {
    if (refusedAlpha.value || (draft.value !== undefined && cannotStoreAlpha.value)) {
      return t.value(
        'color.hex3Transparency',
        'Three-digit hex cannot store transparency. Enter an opaque color, or clear the value.',
      );
    }
    return text.value && !color.value ? t.value('color.invalid', 'Enter a supported color.') : '';
  });
  const placeholder = computed(
    () =>
      options.value.placeholder ??
      t.value(`color.placeholder.${format.value}`, placeholders[format.value]),
  );
  const picker = computed(() => ({
    autofocus: focusPicker,
    sourcePath: target.value.path,
    sourceValue: target.value.data,
    color: color.value,
    format: format.value,
    disabled: !editable.value,
    displayValue: textEntry.value ? undefined : storedText.value,
    readonlyValue: readonlyValue.value,
    error: error.value,
    invalid: !!(error.value || target.value.errors),
    required: !textEntry.value && target.value.required,
  }));

  function reset() {
    input.cancelComposition();
    draft.value = undefined;
    refusedAlpha.value = false;
  }

  function write(value: string | undefined) {
    reset();
    if (!Object.is(target.value.data, value)) commit(value);
  }

  function changeText(value: string) {
    if (!editable.value) return;
    refusedAlpha.value = false;
    if (!value) write(clearValue);
    else draft.value = value;
  }

  function changeColor(next: RgbaColor) {
    if (!editable.value) return;
    const value = serializeColor(next, format.value);
    if (value === undefined) refusedAlpha.value = true;
    else write(value);
  }

  function flush() {
    if (input.draftText.value === undefined && draft.value !== undefined && color.value)
      changeColor(color.value);
  }

  function clear() {
    if (editable.value) write(clearValue);
  }

  watch([() => target.value.path, () => target.value.data, editable, textEntry, format], reset, {
    flush: 'sync',
  });
  usePendingEdits().register({
    flush,
    cancel: reset,
    isPending: () => editable.value && draft.value !== undefined,
    isBlocked: () =>
      editable.value &&
      (refusedAlpha.value ||
        (draft.value !== undefined && (!color.value || cannotStoreAlpha.value))),
  });
  return {
    focusText,
    changeColor,
    changeText: input.commitText,
    clear,
    color,
    editable,
    error,
    flush,
    format,
    inputDisabled,
    picker,
    placeholder,
    text: input.value,
    textEvents: input.events,
    textEntry,
  };
}

export function useColorControl(
  {
    control,
    appliedOptions,
    controlWrapper,
    clearable,
    onChange,
    handleFocus,
    handleBlur,
  }: {
    control: Readonly<Ref<ColorTarget & { id: string; label: string }>>;
    appliedOptions: Parameters<typeof useColorInput>[1];
    controlWrapper: Readonly<
      Ref<{ description?: string; errors?: string; persistentHint?: boolean }>
    >;
    clearable: Readonly<Ref<boolean>>;
    onChange: (value: string | undefined) => void;
    handleFocus: () => void;
    handleBlur: () => void;
  },
  clearValue: string | undefined,
) {
  const colorInput = reactive(useColorInput(control, appliedOptions, onChange, clearValue));
  const errors = computed(() => colorInput.error || controlWrapper.value.errors);
  const feedback = computed(
    () =>
      errors.value ||
      (controlWrapper.value.persistentHint ? controlWrapper.value.description : undefined),
  );
  const feedbackId = computed(() =>
    feedback.value ? `${control.value.id}-color-feedback` : undefined,
  );
  const pickerProps = computed(() => ({
    ...colorInput.picker,
    label: control.value.label,
    id: colorInput.textEntry ? undefined : `${control.value.id}-input`,
    feedback: colorInput.textEntry ? undefined : feedback.value,
    clearable: clearable.value && !!colorInput.text,
  }));
  const pickerEvents = {
    change: colorInput.changeColor,
    clear: colorInput.clear,
    focus: handleFocus,
    blur: handleBlur,
  };
  function flushAndBlur() {
    colorInput.flush();
    handleBlur();
  }
  return { colorInput, errors, feedbackId, pickerProps, pickerEvents, flushAndBlur };
}
