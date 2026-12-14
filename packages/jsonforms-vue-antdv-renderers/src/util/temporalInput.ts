import { useTemporalDraft } from '@chobantonov/jsonforms-vue-renderer-common';
import type { Dayjs } from 'dayjs';
import { computed, h, mergeProps, type Ref, type VNode } from 'vue';

type Target = {
  path: string;
  data?: unknown;
  errors?: string;
  enabled: boolean;
  readonly: boolean;
};

export function useAntdvTemporalInput(
  target: Readonly<Ref<Target>>,
  value: Readonly<Ref<Dayjs | null | undefined>>,
  format: Readonly<Ref<string>>,
  saveFormat: Readonly<Ref<string>>,
  mode: 'date' | 'time' | 'date-time',
  onChange: (value: string | undefined) => void,
) {
  const draft = useTemporalDraft({
    value: () => target.value.data,
    displayValue: () => value.value?.format(format.value) ?? '',
    path: () => target.value.path,
    editable: () => target.value.enabled && !target.value.readonly,
    mode: () => mode,
    displayFormat: () => format.value,
    saveFormat: () => saveFormat.value,
    onChange,
  });

  function inputRender(
    native: Record<string, unknown>,
    render?: (props: Record<string, unknown>) => VNode,
  ) {
    const props = mergeProps(native, draft.inputEvents, {
      value: draft.inputOverride.value ?? native.value,
      'aria-invalid': draft.error.value || target.value.errors ? 'true' : native['aria-invalid'],
    });
    props.onInput = (event: Event) => {
      const input = event.target as HTMLInputElement;
      draft.change(input.value);
      if (!draft.error.value && typeof native.onInput === 'function') native.onInput(event);
    };
    return render ? render(props) : h('input', props);
  }

  const canClearInput = computed(() => {
    const current = draft.inputOverride.value ?? target.value.data;
    return target.value.enabled && !target.value.readonly && current != null && current !== '';
  });

  return { inputRender, inputError: draft.error, discardInput: draft.discard, canClearInput };
}
