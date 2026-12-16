import type { ControlElement, DispatchPropsOfControl } from '@jsonforms/core';
import { useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { determineClearValue } from '@jsonforms/vue-vuetify';
import {
  applyControlValueOptions,
  useChoiceOptions,
  useDeferredChange,
  useControlAppliedOptions,
} from '@chobantonov/jsonforms-vue-renderer-common';
import get from 'lodash/get';
import isPlainObject from 'lodash/isPlainObject';
import { computed, ref, type ComputedRef } from 'vue';
import { useVuetifyTemporalCellInput } from '../util/temporalInput';

export function useVuetifyTemporalCell(
  props: RendererProps<ControlElement>,
  mode: Parameters<typeof useVuetifyTemporalCellInput>[1],
) {
  const date = mode === 'date';
  const clearValue = date ? determineClearValue('') : '';
  const binding = useVuetifyExtendedCell(
    useJsonFormsCell(props),
    date ? undefined : (value) => value || '',
  );
  return { ...binding, ...useVuetifyTemporalCellInput(binding, mode, clearValue) };
}

export const inputId = (cell: { id?: string }) => (cell.id ? `${cell.id}-input` : undefined);
export const isInputDisabled = (cell: { enabled: boolean; readonly: boolean }) =>
  !cell.enabled || cell.readonly;

export function useVuetifyChoiceCellOptions(
  cell: Parameters<typeof useChoiceOptions>[0],
  onChange: (value: unknown) => void,
) {
  return useChoiceOptions(cell, (value) => {
    // Retain the cell's empty-string clear value when it cannot select an option.
    const emptyIsChoice = cell.value.options?.some((option) => option.value === '');
    onChange(value === undefined && !emptyIsChoice ? '' : value);
  });
}

export const useVuetifyExtendedCell = <
  T extends {
    config: any;
    schema: { maxLength?: number };
    uischema: ControlElement;
    path: string;
    enabled: boolean;
    readonly: boolean;
    data?: unknown;
  },
  I extends { cell: ComputedRef<T> } & DispatchPropsOfControl,
>(
  input: I,
  adaptValue: (value: any) => any = (value) => value,
  debounceWait?: number,
) => {
  const appliedOptions = useControlAppliedOptions({ control: input.cell });
  const clearable = computed(() => {
    const configured = appliedOptions.value.clearable;
    return !isInputDisabled(input.cell.value) && (configured === undefined || Boolean(configured));
  });
  const vuetifyProps = (path: string) => {
    const props = get(appliedOptions.value?.vuetify, path);
    return props && isPlainObject(props) ? props : {};
  };
  const isFocused = ref(false);
  const {
    change: changeEmitter,
    flush,
    pendingValue,
  } = useDeferredChange(input.cell, input.handleChange, debounceWait);

  const onChange = (value: any) => {
    const nextValue = applyControlValueOptions(
      value,
      input.cell.value.schema,
      appliedOptions.value,
      input.cell.value.data,
    );
    changeEmitter?.(input.cell.value.path, adaptValue(nextValue), value);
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
    handleFocus,
    isFocused,
    onChange,
    pendingValue,
    options: computed(() => (input.cell.value as any).options ?? []),
    vuetifyProps,
  };
};
