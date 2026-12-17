import type { ControlElement } from '@jsonforms/core';
import { useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { proxyRefs } from 'vue';
import { determineClearValue, useShadcnTextControl } from '../util';

export { controlInputId as inputId } from '@chobantonov/jsonforms-vue-renderer-common';
export const isDisabled = (control: any): boolean => !control.enabled || control.readonly;

export function usePlainTextField(
  props: RendererProps<ControlElement>,
  widget: 'Input' | 'Textarea',
) {
  const binding = useShadcnTextControl(useJsonFormsControl(props), determineClearValue(''), {
    nativeProps: ({ shadcnProps }) => shadcnProps(widget),
  });
  return proxyRefs({ ...binding, text: proxyRefs(binding.text) });
}
