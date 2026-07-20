import type { ControlElement, DispatchPropsOfControl } from '@jsonforms/core';
import {
  applyControlValueOptions,
  useControlAppliedOptions,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import debounce from 'lodash/debounce';
import get from 'lodash/get';
import isPlainObject from 'lodash/isPlainObject';
import { computed, ref, type ComputedRef } from 'vue';

export const inputId = (cell: { id?: string }) => (cell.id ? `${cell.id}-input` : undefined);
export const isInputDisabled = (cell: { enabled: boolean; readonly: boolean }) =>
  !cell.enabled || cell.readonly;
export const useVuetifyExtendedCell = <
  T extends {
    config: any;
    schema: { maxLength?: number };
    uischema: ControlElement;
    path: string;
    enabled: boolean;
    readonly: boolean;
  },
  I extends { cell: ComputedRef<T> } & DispatchPropsOfControl,
>(
  input: I,
  adaptValue: (value: any) => any = (value) => value,
  debounceWait?: number,
) => {
  const appliedOptions = useControlAppliedOptions({ control: input.cell });
  const clearable = computed(() =>
    appliedOptions.value.clearable !== undefined
      ? appliedOptions.value.clearable && input.cell.value.enabled && !input.cell.value.readonly
      : input.cell.value.enabled && !input.cell.value.readonly,
  );
  const vuetifyProps = (path: string) => {
    const props = get(appliedOptions.value?.vuetify, path);
    return props && isPlainObject(props) ? props : {};
  };
  const isFocused = ref(false);
  const changeEmitter =
    typeof debounceWait === 'number' && input.handleChange
      ? debounce(input.handleChange, debounceWait)
      : input.handleChange;
  const onChange = (value: any) => {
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
    vuetifyProps,
  };
};
