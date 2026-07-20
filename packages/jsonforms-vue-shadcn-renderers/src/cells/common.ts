import type { ControlElement, DispatchPropsOfControl } from '@jsonforms/core';
import debounce from 'lodash/debounce';
import { computed, ref, type ComputedRef } from 'vue';
import {
  applyControlValueOptions,
  isControlEditable,
  useControlAppliedOptions,
  useShadcnProps,
} from '../util';

export const inputId = (cell: { id?: string }) => (cell.id ? `${cell.id}-input` : undefined);

export const isInputDisabled = (cell: { enabled: boolean; readonly: boolean }) =>
  !cell.enabled || cell.readonly;

export const numberValue = (value: unknown, clearValue: unknown) =>
  value === null || value === '' || value === undefined ? clearValue : Number(value);

export const useShadcnCell = <
  T extends {
    uischema: ControlElement;
    path: string;
    config: unknown;
    schema: { maxLength?: number };
    enabled: boolean;
    readonly: boolean;
  },
  I extends { cell: ComputedRef<T> } & DispatchPropsOfControl,
>(
  input: I,
  adaptValue: (value: unknown) => unknown = (value) => value,
  debounceWait?: number,
) => {
  const appliedOptions = useControlAppliedOptions({ control: input.cell });
  const shadcnProps = useShadcnProps(appliedOptions);
  const clearable = computed(() =>
    appliedOptions.value.clearable !== undefined
      ? appliedOptions.value.clearable && isControlEditable(input.cell.value)
      : isControlEditable(input.cell.value),
  );
  const isFocused = ref(false);
  const changeEmitter =
    typeof debounceWait === 'number' && input.handleChange
      ? debounce(input.handleChange, debounceWait)
      : input.handleChange;

  const onChange = (value: unknown) => {
    const nextValue = applyControlValueOptions(
      value,
      input.cell.value.schema,
      appliedOptions.value,
    );
    changeEmitter?.(input.cell.value.path, adaptValue(nextValue));
  };
  const handleFocus = () => {
    isFocused.value = true;
  };
  const handleBlur = () => {
    isFocused.value = false;
    if (changeEmitter && 'flush' in changeEmitter) (changeEmitter as any).flush();
  };

  return {
    ...input,
    appliedOptions,
    clearable,
    handleBlur,
    handleFocus,
    isFocused,
    onChange,
    options: computed(() => (input.cell.value as any).options ?? []),
    shadcnProps,
  };
};
