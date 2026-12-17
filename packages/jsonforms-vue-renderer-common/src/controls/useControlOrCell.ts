import type { ControlElement } from '@jsonforms/core';
import { useJsonFormsCell, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { computed, type Component, type Ref } from 'vue';

type ControlWrapperBinding = {
  controlWrapper: Readonly<Ref<object>>;
  styles: unknown;
  isFocused: Readonly<Ref<boolean>>;
};

export function useControlOrCell<
  ControlBinding extends { control: unknown },
  CellBinding extends { cell: unknown },
>(
  props: RendererProps<ControlElement> & { asCell: boolean },
  bindControl: (input: ReturnType<typeof useJsonFormsControl>) => ControlBinding,
  bindCell: (input: ReturnType<typeof useJsonFormsCell>) => CellBinding,
): {
  binding: ControlBinding | CellBinding;
  controlBinding?: ControlBinding;
  control: ControlBinding['control'] | CellBinding['cell'];
} {
  // The dispatcher mounts separate component instances for controls and cells.
  if (props.asCell) {
    const binding = bindCell(useJsonFormsCell(props));
    return { binding, control: binding.cell };
  }
  const binding = bindControl(useJsonFormsControl(props));
  return { binding, controlBinding: binding, control: binding.control };
}

export function useControlOrCellWrapper(
  props: RendererProps<ControlElement> & { asCell: boolean },
  wrappers: { control: Component; cell: Component; compactTable?: boolean; passFocus?: boolean },
  controlBinding: ControlWrapperBinding | undefined,
  appliedOptions: Readonly<Ref<object>>,
) {
  const compact = computed(
    () =>
      props.asCell ||
      (wrappers.compactTable === true &&
        props.uischema.label === false &&
        props.uischema.options?.table === true),
  );
  const wrapper = computed(() => (compact.value ? wrappers.cell : wrappers.control));
  const wrapperProps = computed(() =>
    controlBinding && !compact.value
      ? {
          ...controlBinding.controlWrapper.value,
          styles: controlBinding.styles,
          appliedOptions: appliedOptions.value,
          ...(wrappers.passFocus === false ? {} : { isFocused: controlBinding.isFocused.value }),
        }
      : {},
  );
  return { compact, wrapper, wrapperProps };
}
