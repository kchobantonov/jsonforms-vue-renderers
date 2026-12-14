import { getTranslator, type JsonSchema7, type StatePropsOfArrayControl } from '@jsonforms/core';
import { useJsonForms } from '@jsonforms/vue';
import cloneDeep from 'lodash/cloneDeep';
import isEqual from 'lodash/isEqual';
import { computed, ref, shallowRef, watch, type Ref } from 'vue';
import { needsDestructiveConfirmation } from '../interaction/confirmation';
import { usePendingEdits } from '../interaction/pendingEdits';
import { containsRemovalGuard } from './containsRemoval';
import type { RowDetailState } from './rowDetails';

interface RowRemoval {
  path: string;
  rows: unknown[];
  indices: number[];
  values: unknown[];
  invalidated: boolean;
}

export function useArrayRowRemoval(
  control: Readonly<Ref<StatePropsOfArrayControl>>,
  options: Readonly<Ref<Record<string, unknown>>>,
  detail: Pick<RowDetailState, 'mutateRows'> | undefined,
  remove: (path: string, indices: number[]) => void,
  catalog: 'arrayTable' | 'agGrid' | 'arrayLayout' | 'listWithDetail',
  focusFallback?: () => HTMLElement | undefined,
) {
  const form = useJsonForms();
  const pending = usePendingEdits(form);
  const text = (key: string, fallback: string) =>
    getTranslator()({ jsonforms: form })(key, fallback) ?? fallback;
  const confirmation = computed(() => ({
    title: text('confirm.delete.title', 'Delete row?'),
    message: text('confirm.delete.message', 'The selected row will be removed.'),
    cancel: text('confirm.decline', 'Cancel'),
    accept: text('confirm.accept', 'Confirm'),
  }));
  let trigger: HTMLElement | undefined;
  const request = shallowRef<RowRemoval>();
  const removing = ref(false);
  const rows = computed<unknown[]>(() =>
    Array.isArray(control.value.data) ? control.value.data : [],
  );

  const permitsRemoval = computed(() => {
    const { enabled, readonly, visible, schema } = control.value;
    return (
      visible &&
      enabled &&
      !readonly &&
      (schema as JsonSchema7).readOnly !== true &&
      options.value.disableRemove !== true
    );
  });
  const minimum = computed(() =>
    options.value.restrict === true ? (control.value.arraySchema?.minItems ?? 0) : 0,
  );

  const containsGuard = computed(() =>
    options.value.restrict === true
      ? containsRemovalGuard(form.core?.ajv, control.value.arraySchema, control.value.rootSchema)
      : undefined,
  );

  function canRemove(indices: readonly number[]) {
    return (
      permitsRemoval.value &&
      indices.length > 0 &&
      indices.every((index) => index >= 0 && index < rows.value.length) &&
      rows.value.length - indices.length >= minimum.value &&
      (containsGuard.value?.(rows.value, indices) ?? true)
    );
  }
  const canRemoveAny = computed(() => rows.value.some((_, index) => canRemove([index])));
  const isConfirming = computed(() => request.value !== undefined);

  function targetIsCurrent(target: RowRemoval) {
    return (
      !target.invalidated &&
      target.path === control.value.path &&
      target.rows === rows.value &&
      canRemove(target.indices) &&
      isEqual(
        target.indices.map((index) => rows.value[index]),
        target.values,
      )
    );
  }

  watch(
    () => request.value && targetIsCurrent(request.value),
    (current) => {
      if (current === false && request.value) request.value.invalidated = true;
    },
    { flush: 'sync' },
  );

  async function apply(target: RowRemoval, prompted: boolean) {
    if (!targetIsCurrent(target)) return;
    removing.value = true;
    try {
      const commit = (indices: number[]) => {
        if (canRemove(indices) && (!prompted || targetIsCurrent(target))) {
          remove(target.path, indices);
        }
      };
      if (detail) {
        await detail.mutateRows(target.indices, commit);
      } else if ((await pending.resolve()) && targetIsCurrent(target)) {
        commit(target.indices);
      }
    } finally {
      removing.value = false;
    }
  }

  function requestRemoval(indices: readonly number[], event?: MouseEvent) {
    if (removing.value || request.value || !canRemove(indices)) return;
    const { path, config, uischema } = control.value;
    const values = indices.map((index) => rows.value[index]);
    const target = {
      path,
      rows: rows.value,
      indices: [...indices],
      values: cloneDeep(values),
      invalidated: false,
    };
    if (
      values.some((value) =>
        needsDestructiveConfirmation(value, 'delete', catalog, uischema.options, config),
      )
    ) {
      trigger = event?.currentTarget instanceof HTMLElement ? event.currentTarget : undefined;
      request.value = target;
    } else {
      void apply(target, false);
    }
  }

  function confirmRemoval() {
    const target = request.value;
    request.value = undefined;
    trigger = undefined;
    if (target) void apply(target, true);
  }

  function cancelRemoval() {
    request.value = undefined;
  }

  function restoreFocus(event?: Event) {
    event?.preventDefault();
    const target =
      trigger?.isConnected && !trigger.matches(':disabled') ? trigger : focusFallback?.();
    trigger = undefined;
    target?.focus({ preventScroll: true });
  }

  return {
    canRemove,
    canRemoveAny,
    isConfirming,
    removing,
    confirmation,
    requestRemoval,
    confirmRemoval,
    cancelRemoval,
    restoreFocus,
  };
}

export type CollectionRemoveDialogState = Pick<
  ReturnType<typeof useArrayRowRemoval>,
  'isConfirming' | 'confirmation' | 'restoreFocus' | 'confirmRemoval' | 'cancelRemoval'
>;
