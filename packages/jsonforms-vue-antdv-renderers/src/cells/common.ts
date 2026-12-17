import { useDeferredChange } from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement, DispatchPropsOfControl } from '@jsonforms/core';
import { computed, ref, type ComputedRef } from 'vue';
import {
  applyControlValueOptions,
  isControlEditable,
  useAntdvProps,
  useControlAppliedOptions,
} from '../util';

export { inputId } from '@chobantonov/jsonforms-vue-renderer-common';

export const isInputDisabled = (cell: { enabled: boolean; readonly: boolean }) =>
  !isControlEditable(cell);

export const useAntdvCell = <
  T extends {
    uischema: ControlElement;
    path: string;
    config: any;
    schema: { maxLength?: number };
    enabled: boolean;
    readonly: boolean;
    data?: unknown;
  },
  I extends {
    cell: ComputedRef<T>;
  } & DispatchPropsOfControl,
>(
  input: I,
  adaptValue: (target: any) => any = (v) => v,
  debounceWait?: number,
) => {
  const appliedOptions = useControlAppliedOptions({ control: input.cell });
  const antdvProps = useAntdvProps(appliedOptions);
  const isFocused = ref(false);
  const {
    change: changeEmitter,
    flush,
    cancel,
    pendingValue,
  } = useDeferredChange(input.cell, input.handleChange, debounceWait);

  const onChange = (value: any, displayedValue?: string) => {
    if (changeEmitter) {
      const nextValue = applyControlValueOptions(
        value,
        input.cell.value.schema,
        appliedOptions.value,
        input.cell.value.data,
      );
      changeEmitter(input.cell.value.path, adaptValue(nextValue), displayedValue);
    }
  };

  const handleFocus = () => {
    isFocused.value = true;
  };

  const handleBlur = () => {
    isFocused.value = false;
    flush();
  };

  const clearable = computed(() =>
    appliedOptions.value.clearable !== undefined
      ? appliedOptions.value.clearable && input.cell.value.enabled
      : isControlEditable(input.cell.value),
  );

  return {
    ...input,
    antdvProps,
    appliedOptions,
    clearable,
    handleBlur,
    flushTextChange: flush,
    cancelTextChange: cancel,
    pendingValue,
    handleFocus,
    isFocused,
    onChange,
  };
};
