import type { ControlElement } from '@jsonforms/core';
import { useJsonFormsCell, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { useAntdvCell } from '../cells/common';
import { determineClearValue, useAntdvControl } from './composition';
import { useAntdvDateInput, useAntdvDateTimeInput, useAntdvTimeInput } from './temporalInput';
import { useTableCellLabel } from '@chobantonov/jsonforms-vue-renderer-common';

const pickers = {
  date: useAntdvDateInput,
  'date-time': useAntdvDateTimeInput,
  time: useAntdvTimeInput,
};
type Mode = keyof typeof pickers;

export function useAntdvTemporalControl<M extends Mode>(
  props: RendererProps<ControlElement>,
  mode: M,
) {
  const clearValue = determineClearValue('');
  const binding = useAntdvControl(useJsonFormsControl(props), (value) => value || clearValue);
  const native = () => binding.antdvProps(mode === 'time' ? 'TimePicker' : 'DatePicker');
  const input = pickers[mode](
    binding.control,
    binding.appliedOptions,
    native,
    clearValue,
    binding.onChange,
  ) as ReturnType<(typeof pickers)[M]>;
  return { ...binding, ...input };
}

export function useAntdvTemporalCell<M extends Mode>(
  props: RendererProps<ControlElement>,
  mode: M,
) {
  const clearValue = determineClearValue('');
  const binding = useAntdvCell(useJsonFormsCell(props), (value) => value || clearValue);
  const native = () => binding.antdvProps(mode === 'time' ? 'TimePicker' : 'DatePicker');
  const tableCellLabel = useTableCellLabel();
  const input = pickers[mode](
    binding.cell,
    binding.appliedOptions,
    native,
    clearValue,
    binding.onChange,
  ) as ReturnType<(typeof pickers)[M]>;
  const inputRender: typeof input.inputRender = (attributes, render) =>
    input.inputRender(
      {
        ...attributes,
        'aria-label':
          native()['aria-label'] ??
          tableCellLabel() ??
          attributes['aria-label'] ??
          binding.cell.value.schema.title,
      },
      render,
    );
  return { ...binding, ...input, inputRender };
}
