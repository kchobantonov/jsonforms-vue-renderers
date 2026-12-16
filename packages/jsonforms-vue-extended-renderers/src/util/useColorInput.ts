import { useTranslator } from '@jsonforms/vue';
import { computed, ref, watch, type Ref } from 'vue';
import { parseColor, resolveColorSaveFormat, serializeColor, type RgbaColor } from '../core/color';
import {
  displayImported,
  isReadonlyInputDisabled,
  usePendingEdits,
} from '@chobantonov/jsonforms-vue-renderer-common';

type ColorTarget = {
  path: string;
  data: unknown;
  enabled: boolean;
  readonly?: boolean;
  visible?: boolean;
  config?: { separateReadonlyFromDisabled?: boolean };
};
type ColorOptions = { colorSaveFormat?: unknown; colorTextEntry?: boolean; placeholder?: string };
const placeholders = { hex: '#RRGGBB', hex3: '#RGB', rgb: 'rgb(r, g, b)', hsb: 'hsb(h, s%, b%)' };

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
    color: color.value,
    format: format.value,
    disabled: !editable.value,
    readonlyValue: readonlyValue.value,
    error: error.value,
  }));

  function reset() {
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
    if (draft.value !== undefined && color.value) changeColor(color.value);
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
    changeColor,
    changeText,
    clear,
    color,
    editable,
    error,
    flush,
    format,
    inputDisabled,
    picker,
    placeholder,
    text,
    textEntry,
  };
}
