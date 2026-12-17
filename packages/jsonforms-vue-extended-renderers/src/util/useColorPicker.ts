import { useTranslator } from '@jsonforms/vue';
import { usePendingEdits, useTextInput } from '@chobantonov/jsonforms-vue-renderer-common';
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { parseColor, serializeColor, type ColorSaveFormat, type RgbaColor } from '../core/color';

export type ColorPickerProps = {
  id?: string;
  label?: string;
  color?: RgbaColor;
  format: ColorSaveFormat;
  disabled: boolean;
  displayValue?: string;
  readonlyValue?: string;
  clearable: boolean;
  error?: string;
  invalid?: boolean;
  required?: boolean;
  feedback?: string;
  sourcePath?: string;
  sourceValue?: unknown;
  autofocus?: boolean;
};

export type ColorPickerEvents = { change: [color: RgbaColor]; clear: []; focus: []; blur: [] };

export function useColorPicker(
  props: ColorPickerProps,
  change: (value: RgbaColor) => void,
  elements: { trigger: () => HTMLElement | undefined; inspection: () => HTMLElement | undefined },
  close: () => void,
) {
  const t = useTranslator();
  const view = ref<ColorSaveFormat>();
  const draft = ref<string>();
  const inspecting = computed(() => props.readonlyValue !== undefined);
  const chooseLabel = computed(() => t.value('editor.chooseColor', 'Choose a color'));
  const triggerLabel = computed(() =>
    props.label
      ? t
          .value('color.chooseFor', 'Choose color for {label}', { label: props.label })
          .replace('{label}', props.label)
      : chooseLabel.value,
  );
  const invalid = computed(() => !!(props.invalid || props.error) || undefined);
  const description = computed(
    () =>
      [
        props.required && t.value('control.required', 'Required field'),
        props.displayValue,
        props.feedback,
      ]
        .filter(Boolean)
        .join(' ') || undefined,
  );
  const channelError = computed(
    () =>
      props.error ||
      (invalidDraft.value ? t.value('color.invalid', 'Enter a supported color.') : ''),
  );
  const parsedDraft = computed(() => parseColor(draft.value));
  const invalidDraft = computed(() => draft.value !== undefined && !parsedDraft.value);
  const swatch = computed(() => props.color && serializeColor(props.color, 'hex'));
  const nativeValue = computed(() =>
    props.color ? serializeColor({ ...props.color, a: 1 }, 'hex') : '#ffffff',
  );
  const opacity = computed(() => Math.round((props.color?.a ?? 1) * 100));
  const display = computed(() =>
    props.color ? (serializeColor(props.color, view.value ?? props.format) ?? swatch.value) : '',
  );
  const channelInput = useTextInput(
    computed(() => ({
      path: props.sourcePath ?? props.id ?? '',
      data: props.sourcePath === undefined ? props.color : props.sourceValue,
      display: display.value,
      schema: {},
      enabled: !props.disabled,
      readonly: props.disabled,
    })),
    ref({}),
    flush,
    stage,
    undefined,
    draft,
  );

  function setView(format: ColorSaveFormat) {
    view.value = format;
    discardDraft();
  }

  function discardDraft() {
    draft.value = undefined;
    channelInput.cancelComposition();
  }

  function stage(value: string) {
    if (!props.disabled) draft.value = value === display.value ? undefined : value;
  }

  function flush() {
    const color = parsedDraft.value;
    if (props.disabled || channelInput.draftText.value !== undefined || !color) return;
    draft.value = undefined;
    change(color);
  }

  function confirm(event: KeyboardEvent) {
    if (event.isComposing) return;
    event.preventDefault();
    flush();
  }

  function chooseNativeHex(value: string) {
    const color = parseColor(value);
    if (color && !props.disabled) change({ ...color, a: props.color?.a ?? 1 });
    discardDraft();
  }

  function chooseOpacity(value: number) {
    if (props.color && !props.disabled) {
      discardDraft();
      change({ ...props.color, a: value / 100 });
    }
  }

  function restoreFocus() {
    (elements.inspection() ?? elements.trigger())?.focus();
  }

  onMounted(() => {
    if (props.autofocus && (!props.disabled || inspecting.value)) restoreFocus();
  });

  watch(
    () => props.disabled,
    (disabled) => {
      if (disabled) {
        discardDraft();
        close();
      }
    },
  );
  watch(
    [
      () => props.sourcePath,
      () => (props.sourcePath === undefined ? props.color : props.sourceValue),
      () => props.format,
    ],
    discardDraft,
    { flush: 'sync' },
  );
  usePendingEdits().register({
    flush,
    cancel: discardDraft,
    isPending: () => !props.disabled && draft.value !== undefined,
  });
  watch(inspecting, async (readonly) => {
    const previous = readonly ? elements.trigger() : elements.inspection();
    if (!previous?.matches(':focus')) return;
    await nextTick();
    restoreFocus();
  });

  return {
    t,
    inspecting,
    chooseLabel,
    triggerLabel,
    invalid,
    description,
    channelError,
    view,
    draft,
    swatch,
    nativeValue,
    opacity,
    text: channelInput.value,
    channelEvents: channelInput.events,
    stage: channelInput.commitText,
    flush,
    confirm,
    setView,
    discardDraft,
    chooseNativeHex,
    chooseOpacity,
    restoreFocus,
  };
}
