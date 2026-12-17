import { useDeferredChange } from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement, DispatchPropsOfControl } from '@jsonforms/core';
import { computed, ref, type ComputedRef } from 'vue';
import {
  applyControlValueOptions,
  isControlEditable,
  useControlAppliedOptions,
  useShadcnProps,
} from '../util';

export { inputId } from '@chobantonov/jsonforms-vue-renderer-common';

export const isInputDisabled = (cell: { enabled: boolean; readonly: boolean }) =>
  !cell.enabled || cell.readonly;

export const useShadcnCell = <
  T extends {
    uischema: ControlElement;
    path: string;
    config: unknown;
    schema: { maxLength?: number };
    enabled: boolean;
    readonly: boolean;
    data?: unknown;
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
  const {
    change: changeEmitter,
    flush,
    cancel,
    pendingValue,
  } = useDeferredChange(input.cell, input.handleChange, debounceWait);

  const onChange = (value: unknown, displayedValue?: string) => {
    const nextValue = applyControlValueOptions(
      value,
      input.cell.value.schema,
      appliedOptions.value,
      input.cell.value.data,
    );
    changeEmitter?.(input.cell.value.path, adaptValue(nextValue), displayedValue);
  };
  const handleFocus = () => {
    isFocused.value = true;
  };
  const handleBlur = () => {
    isFocused.value = false;
    flush();
  };

  return {
    ...input,
    appliedOptions,
    clearable,
    handleBlur,
    flushTextChange: flush,
    cancelTextChange: cancel,
    pendingValue,
    handleFocus,
    isFocused,
    onChange,
    options: computed(() => (input.cell.value as any).options ?? []),
    shadcnProps,
  };
};
