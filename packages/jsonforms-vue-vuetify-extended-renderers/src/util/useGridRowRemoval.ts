import {
  needsDestructiveConfirmation,
  type RowDetailState,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { StatePropsOfArrayControl } from '@jsonforms/core';
import cloneDeep from 'lodash/cloneDeep';
import isEqual from 'lodash/isEqual';
import { computed, ref, shallowRef, type Ref } from 'vue';

interface RowRemoval {
  path: string;
  rows: unknown[];
  indices: number[];
  values: unknown[];
}

export function useGridRowRemoval(
  control: Readonly<Ref<StatePropsOfArrayControl>>,
  options: Readonly<Ref<Record<string, unknown>>>,
  selected: Readonly<Ref<number[]>>,
  detail: RowDetailState,
  remove: (path: string, indices: number[]) => void,
) {
  const request = shallowRef<RowRemoval>();
  const removing = ref(false);
  const rows = computed<unknown[]>(() =>
    Array.isArray(control.value.data) ? control.value.data : [],
  );

  function canRemove(indices: readonly number[]) {
    const { enabled, readonly, arraySchema } = control.value;
    return (
      enabled &&
      !readonly &&
      options.value.disableRemove !== true &&
      indices.length > 0 &&
      indices.every((index) => index >= 0 && index < rows.value.length) &&
      (options.value.restrict !== true ||
        rows.value.length - indices.length >= (arraySchema?.minItems ?? 0))
    );
  }
  const isConfirming = computed(() => request.value !== undefined);
  const canRemoveSelected = computed(
    () => !removing.value && !isConfirming.value && canRemove(selected.value),
  );

  async function apply(target: RowRemoval) {
    if (
      target.path !== control.value.path ||
      target.rows !== rows.value ||
      !canRemove(target.indices)
    )
      return;
    if (
      !isEqual(
        target.indices.map((index) => rows.value[index]),
        target.values,
      )
    )
      return;
    removing.value = true;
    try {
      await detail.mutateRows(target.indices, (indices) => {
        if (canRemove(indices)) remove(target.path, indices);
      });
    } finally {
      removing.value = false;
    }
  }

  function requestRemoval() {
    if (!canRemoveSelected.value) return;
    const { path, config, uischema } = control.value;
    const indices = [...selected.value];
    const values = indices.map((index) => rows.value[index]);
    const target = { path, rows: rows.value, indices, values: cloneDeep(values) };
    if (
      values.some((value) =>
        needsDestructiveConfirmation(value, 'delete', 'agGrid', uischema.options, config),
      )
    ) {
      request.value = target;
    } else {
      void apply(target);
    }
  }

  function confirmRemoval() {
    const target = request.value;
    request.value = undefined;
    if (target) void apply(target);
  }

  function cancelRemoval() {
    request.value = undefined;
  }

  return { isConfirming, canRemoveSelected, requestRemoval, confirmRemoval, cancelRemoval };
}
