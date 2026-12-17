import { useTranslator } from '@jsonforms/vue';
import { computed, toValue, type MaybeRefOrGetter, type Ref } from 'vue';
import { useRetainedMixedTreeValue } from '../mixed/mixedTreeValue';
import { nativeInputPermissions, type NativeInputPermissions } from './controlOptions';
import { watchUnsupportedInputAdornments, type InputAdornmentOptions } from './inputAdornments';
import { sliderTrack, type sliderState } from './slider';

type SliderState = ReturnType<typeof sliderState>;
type SliderControl = {
  readonly id: string;
  readonly label: string;
  readonly errors: string;
  readonly path: string;
  readonly data: unknown;
  readonly enabled: boolean;
  readonly readonly: boolean;
  readonly visible: boolean;
  readonly config?: { separateReadonlyFromDisabled?: boolean };
};

const navigationKeys = [
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
  'PageUp',
  'PageDown',
];

export function isSliderKey(event: KeyboardEvent, includeSpace = false) {
  return (
    event.target instanceof Element &&
    event.target.getAttribute('role') === 'slider' &&
    (navigationKeys.includes(event.key) || (includeSpace && event.key === ' '))
  );
}

export function useSliderControl(
  binding: {
    control: Readonly<Ref<SliderControl>>;
    clearable: Readonly<Ref<boolean>>;
    appliedOptions?: Readonly<Ref<InputAdornmentOptions>>;
    onChange: (value: number | undefined) => void;
  },
  slider: Readonly<Ref<SliderState>>,
  widgetLimited: Readonly<Ref<boolean>>,
  clearValue: number | undefined,
  nativeProps: MaybeRefOrGetter<NativeInputPermissions> = {},
) {
  const { control, clearable, onChange } = binding;
  watchUnsupportedInputAdornments(
    () => (control.value.visible ? binding.appliedOptions?.value : undefined),
    () => control.value.path,
  );
  const t = useTranslator();
  const retainValue = useRetainedMixedTreeValue(() => control.value.path);
  const track = computed(() => sliderTrack(slider.value));
  const precisionLimited = computed(() => slider.value.precisionLimited || widgetLimited.value);
  const permissions = computed(() => nativeInputPermissions(control.value, toValue(nativeProps)));

  const editable = computed(
    () => control.value.visible && !permissions.value.disabled && !permissions.value.readonly,
  );
  const disabled = computed(
    () => !editable.value || !slider.value.usable || precisionLimited.value,
  );
  const canClear = computed(
    () => editable.value && clearable.value && control.value.data !== undefined && !retainValue(),
  );
  const valueText = computed(() => {
    if (slider.value.missing) return t.value('control.notSet', 'Not set');
    const value = JSON.stringify(control.value.data) ?? String(control.value.data);
    return slider.value.invalid && !precisionLimited.value
      ? t.value('slider.invalidValue', `Invalid value: ${value}`, { value })
      : value;
  });
  const diagnostic = computed(() => {
    if (precisionLimited.value)
      return t.value(
        'slider.precisionLimit',
        'This range cannot be represented accurately by the slider',
      );
    if (!slider.value.usable)
      return t.value('slider.noValidValues', 'No selectable values in this range');
    return undefined;
  });

  const unavailable = computed(
    () => !control.value.visible || permissions.value.disabled || !!diagnostic.value,
  );
  const field = computed(() => {
    const { id, label, errors } = control.value;
    const { usable, minimum, maximum, invalid } = slider.value;
    return {
      id: `${id}-input`,
      label,
      minimum: usable ? minimum : undefined,
      maximum: usable ? maximum : undefined,
      position: track.value.read(track.value.position),
      valueText: valueText.value,
      diagnostic: diagnostic.value,
      invalid: !!errors || (usable && invalid),
      disabled: unavailable.value,
      readonly: permissions.value.readonly && !unavailable.value,
    };
  });

  function commit(value: number | undefined) {
    if (!disabled.value && value !== undefined && value !== control.value.data) onChange(value);
  }

  function change(position: unknown) {
    if (!slider.value.singleValue) commit(track.value.read(position));
  }

  function confirm() {
    const { singleValue, missing, invalid } = slider.value;
    if (singleValue) commit(slider.value.minimum);
    else if (missing || invalid) change(track.value.position);
  }

  function clear() {
    if (canClear.value) onChange(clearValue);
  }

  function confirmKey(event: KeyboardEvent) {
    if (!slider.value.singleValue && isSliderKey(event)) confirm();
  }

  function commitSingleKey(event: KeyboardEvent) {
    if (!slider.value.singleValue || disabled.value || !isSliderKey(event, true)) return;
    event.preventDefault();
    event.stopPropagation();
    confirm();
  }

  return {
    track,
    field,
    disabled,
    unavailable,
    canClear,
    valueText,
    commit,
    change,
    confirm,
    clear,
    confirmKey,
    commitSingleKey,
  };
}
