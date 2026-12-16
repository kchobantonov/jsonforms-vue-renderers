import {
  useArrayRowRemoval,
  type RowDetailState,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { JsonSchema, StatePropsOfArrayControl } from '@jsonforms/core';
import { computed, type Ref } from 'vue';

export function useGridRowRemoval(
  control: Readonly<Ref<StatePropsOfArrayControl>>,
  options: Readonly<Ref<Record<string, unknown>>>,
  selected: Readonly<Ref<number[]>>,
  detail: RowDetailState,
  remove: (path: string, indices: number[]) => void,
  dispatchSchema?: () => JsonSchema,
) {
  const removal = useArrayRowRemoval(
    control,
    options,
    detail,
    remove,
    'agGrid',
    undefined,
    dispatchSchema,
  );
  const canRemoveSelected = computed(
    () =>
      !removal.removing.value && !removal.isConfirming.value && removal.canRemove(selected.value),
  );
  return {
    ...removal,
    canRemoveSelected,
    requestRemoval: () => removal.requestRemoval(selected.value),
  };
}
