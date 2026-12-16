import { inject, useId, type InjectionKey, type Ref } from 'vue';

export const CellFeedbackIdScope: InjectionKey<string> = Symbol('CellFeedbackIdScope');

export function useScopedCellId(kind: 'error' | 'stored-value') {
  const scope = inject(CellFeedbackIdScope, '');
  return `jsonforms-cell-${kind}:${scope}:${useId()}`;
}

export function useCellFeedbackDescription(control: Readonly<Ref<{ errors?: string }>>) {
  const errorId = useScopedCellId('error');
  function feedbackProps(nativeProps: Record<string, unknown>) {
    if (!control.value.errors) return {};
    return {
      'aria-invalid': true,
      'aria-describedby': [nativeProps['aria-describedby'], errorId].filter(Boolean).join(' '),
    };
  }
  return { errorId, feedbackProps };
}
