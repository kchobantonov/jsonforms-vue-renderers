import { and, formatIs, isStringControl, optionIs, or } from '@jsonforms/core';
import { computed, type Ref } from 'vue';
import { controlInputId } from './controlOptions';
import { useTextInput } from './textInput';

export const isPasswordControl = and(
  isStringControl,
  or(formatIs('password'), optionIs('format', 'password')),
);

export function passwordFieldAttributes(
  control: {
    id: string;
    path: string;
    enabled: boolean;
    readonly: boolean;
    errors: string;
    label: string;
    required?: boolean;
  },
  options: { focus?: boolean; placeholder?: string; hideLabel?: boolean },
) {
  return {
    id: controlInputId(control),
    path: control.path,
    disabled: !control.enabled,
    readonly: control.readonly,
    autofocus: options.focus,
    placeholder: options.placeholder,
    'aria-invalid': !!control.errors,
    'aria-label': options.hideLabel ? control.label : undefined,
    'aria-required': control.required || undefined,
  };
}

function isLengthBound(value: number | undefined, minimum: number): value is number {
  return value !== undefined && Number.isInteger(value) && value >= minimum;
}

export function passwordBoxCount(
  variant: unknown,
  schema: { minLength?: number; maxLength?: number },
  value: unknown,
) {
  const { minLength, maxLength } = schema;
  if (variant !== 'otp' || !isLengthBound(minLength, 0) || !isLengthBound(maxLength, 1)) return;
  if (minLength > maxLength) return;
  if (typeof value === 'string' && Array.from(value).length > maxLength) return;
  return maxLength;
}

export function usePasswordInput(binding: {
  control: Parameters<typeof useTextInput>[0] &
    Readonly<Ref<{ schema: { minLength?: number; maxLength?: number } }>>;
  appliedOptions: Parameters<typeof useTextInput>[1] & Readonly<Ref<{ variant?: unknown }>>;
  flushTextChange: () => void;
  onChange: Parameters<typeof useTextInput>[3];
  pendingTextValue: Readonly<Ref<unknown>>;
}) {
  const { control, appliedOptions, flushTextChange, onChange, pendingTextValue } = binding;
  const text = useTextInput(
    control,
    appliedOptions,
    flushTextChange,
    onChange,
    undefined,
    pendingTextValue,
  );
  const segments = computed(() =>
    passwordBoxCount(appliedOptions.value.variant, control.value.schema, control.value.data),
  );
  function commitCode(value: string) {
    text.commitText(value);
    flushTextChange();
  }
  return { ...text, segments, commitCode };
}
