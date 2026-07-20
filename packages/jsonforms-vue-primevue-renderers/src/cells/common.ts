import type { ControlElement, DispatchPropsOfControl } from '@jsonforms/core';
import debounce from 'lodash/debounce';
import get from 'lodash/get';
import isPlainObject from 'lodash/isPlainObject';
import { computed, ref, type ComputedRef } from 'vue';
import {
  applyControlValueOptions,
  isControlEditable,
  useControlAppliedOptions,
} from '../util';

export const inputId = (cell: { id?: string }) =>
  cell.id ? `${cell.id}-input` : undefined;

export const isInputDisabled = (cell: {
  enabled: boolean;
  readonly: boolean;
}) => !isControlEditable(cell);

export const numberValue = (value: any, clearValue: any) =>
  value === null || value === '' || value === undefined ? clearValue : value;

export const usePrimeVueCell = <
  T extends {
    uischema: ControlElement;
    path: string;
    config: any;
    schema: { maxLength?: number };
    enabled: boolean;
    readonly: boolean;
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
  const isFocused = ref(false);
  const changeEmitter =
    typeof debounceWait === 'number' && input.handleChange
      ? debounce(input.handleChange, debounceWait)
      : input.handleChange;

  const onChange = (value: any) => {
    if (changeEmitter) {
      const nextValue = applyControlValueOptions(
        value,
        input.cell.value.schema,
        appliedOptions.value,
      );
      changeEmitter(input.cell.value.path, adaptValue(nextValue));
    }
  };

  const handleFocus = () => {
    isFocused.value = true;
  };

  const handleBlur = () => {
    isFocused.value = false;
    if (changeEmitter && (changeEmitter as any).flush) {
      (changeEmitter as any).flush();
    }
  };

  const primevueProps = (path: string) => {
    const props = get(appliedOptions.value?.primevue, path);
    return props && isPlainObject(props) ? props : {};
  };

  const clearable = computed(() =>
    appliedOptions.value.clearable !== undefined
      ? appliedOptions.value.clearable && input.cell.value.enabled
      : isControlEditable(input.cell.value),
  );

  return {
    ...input,
    appliedOptions,
    clearable,
    handleBlur,
    handleFocus,
    isFocused,
    onChange,
    primevueProps,
  };
};
