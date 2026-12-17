import {
  isReadonlyInputDisabled,
  useTableCellLabel,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { computed, type Ref } from 'vue';

type PrimitiveFieldProps = {
  value?: unknown;
  path: string;
  kind?: 'boolean' | 'null';
  disabled?: boolean;
  readonly?: boolean;
  clearable?: boolean;
  toggle?: boolean;
  label?: string;
  inputProps?: Record<string, unknown>;
};

export type { PrimitiveFieldProps };

export function primitiveFieldState(
  control: { data?: unknown; path: string } & Parameters<typeof isReadonlyInputDisabled>[0],
) {
  return {
    value: control.data,
    path: control.path,
    disabled: isReadonlyInputDisabled(control),
    readonly: control.readonly,
  };
}

export function primitivePresenceProps(
  { value, path, kind, disabled, readonly, clearable, inputProps }: PrimitiveFieldProps,
  booleanClearValue: boolean | undefined,
  nullClearValue: null | undefined,
) {
  const id = inputProps?.id;
  return {
    value,
    path,
    kind,
    disabled: disabled || inputProps?.disabled === true,
    readonly: readonly || inputProps?.readonly === true,
    clearable,
    inputId: typeof id === 'string' ? id : undefined,
    clearValue: kind === 'null' ? nullClearValue : booleanClearValue,
  };
}

type BooleanControl = Parameters<typeof primitiveFieldState>[0] & {
  label: string;
  required?: boolean;
  errors?: string;
};

export function useBooleanCellPresentation(
  options: Readonly<Ref<{ toggle?: boolean }>>,
  forceToggle: () => boolean = () => false,
) {
  return {
    toggle: computed(() => forceToggle() || options.value.toggle === true),
    tableCellLabel: useTableCellLabel(),
  };
}

export function useBooleanFieldPresentation<T extends BooleanControl>(
  binding: {
    control: Readonly<Ref<T>>;
    appliedOptions: Readonly<
      Ref<{ hideLabel?: boolean; hideCheckboxLabel?: boolean; focus?: boolean }>
    >;
    computedLabel: Readonly<Ref<string>>;
    clearable: Readonly<Ref<boolean>>;
    handleFocus: () => void;
    handleBlur: () => void;
  },
  toggle: () => boolean,
  inputId: (control: T) => string | undefined,
  frameworkProps: () => Record<string, unknown>,
) {
  const { control, appliedOptions, computedLabel, clearable, handleFocus, handleBlur } = binding;
  const wrapperAppliedOptions = computed(() => ({
    ...appliedOptions.value,
    hideLabel: !toggle() || appliedOptions.value.hideLabel,
  }));
  const inlineLabel = computed(() => {
    const { hideLabel, hideCheckboxLabel } = appliedOptions.value;
    if (!toggle() && !hideLabel && !hideCheckboxLabel) return computedLabel.value;
  });
  const fieldProps = computed(() => ({
    ...primitiveFieldState(control.value),
    clearable: clearable.value,
    toggle: toggle(),
    label: inlineLabel.value,
    inputProps: {
      ...frameworkProps(),
      id: inputId(control.value),
      'aria-label': control.value.label,
      'aria-required': control.value.required || undefined,
      'aria-invalid': !!control.value.errors || undefined,
      autofocus: appliedOptions.value.focus,
      onFocus: handleFocus,
      onBlur: handleBlur,
    },
  }));
  return { wrapperAppliedOptions, fieldProps };
}
