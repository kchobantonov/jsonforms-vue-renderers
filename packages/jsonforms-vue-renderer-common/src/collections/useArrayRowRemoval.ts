import {
  getTranslator,
  type JsonSchema,
  type JsonSchema7,
  type StatePropsOfArrayControl,
} from '@jsonforms/core';
import { useJsonForms } from '@jsonforms/vue';
import cloneDeep from 'lodash/cloneDeep';
import isEqual from 'lodash/isEqual';
import { computed, onScopeDispose, ref, shallowRef, watch, type Ref } from 'vue';
import { needsDestructiveConfirmation } from '../interaction/confirmation';
import { usePendingEdits } from '../interaction/pendingEdits';
import { containsRemovalGuard } from './containsRemoval';
import { arrayItemConstraints } from './arrayItemConstraints';
import { authoredReferenceSchema } from '../objects/schemaConjunction';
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
  mutation: Pick<RowDetailState, 'mutateRows'> | undefined,
  remove: (path: string, indices: number[]) => void,
  catalog: 'arrayTable' | 'agGrid' | 'arrayLayout' | 'listWithDetail',
  focusFallback?: () => HTMLElement | undefined,
  dispatchSchema?: () => JsonSchema,
) {
  const form = useJsonForms();
  const pending = usePendingEdits(form);
  const text = (key: string, fallback: string) =>
    getTranslator()({ jsonforms: form })(key, fallback) ?? fallback;
  const request = shallowRef<RowRemoval>();
  const multiple = computed(() => (request.value?.indices.length ?? 0) > 1);
  const confirmation = computed(() => ({
    title: text('confirm.delete.title', multiple.value ? 'Delete selected rows?' : 'Delete row?'),
    message: text(
      'confirm.delete.message',
      multiple.value ? 'The selected rows will be removed.' : 'The selected row will be removed.',
    ),
    cancel: text('confirm.decline', 'Cancel'),
    accept: text('confirm.accept', 'Confirm'),
  }));
  let trigger: HTMLElement | undefined;
  let disposed = false;
  onScopeDispose(() => (disposed = true));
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
  const constraintSchema = computed(() => {
    const { arraySchema, uischema } = control.value;
    const authored = dispatchSchema?.();
    return (authored && authoredReferenceSchema(authored, uischema)) ?? arraySchema;
  });
  const bounds = computed(() =>
    options.value.restrict === true
      ? arrayItemConstraints(
          constraintSchema.value,
          control.value.rootSchema,
          form.core?.ajv,
          control.value.arraySchema,
        )
      : arrayItemConstraints(undefined),
  );
  const containsGuard = computed(() =>
    options.value.restrict === true
      ? containsRemovalGuard(form.core?.ajv, constraintSchema.value, control.value.rootSchema)
      : undefined,
  );

  function canRemove(indices: readonly number[]) {
    return (
      !disposed &&
      permitsRemoval.value &&
      indices.length > 0 &&
      indices.every((index) => index >= 0 && index < rows.value.length) &&
      rows.value.length - indices.length >= bounds.value.minItems &&
      (containsGuard.value?.(rows.value, indices) ?? true)
    );
  }
  const canRemoveAny = computed(() => rows.value.some((_, index) => canRemove([index])));
  const isConfirming = computed(() => request.value !== undefined);

  function matchesConfirmedValues(indices: readonly number[], target: RowRemoval) {
    return isEqual(
      indices.map((index) => rows.value[index]),
      target.values,
    );
  }

  function targetIsCurrent(target: RowRemoval) {
    return (
      !target.invalidated &&
      target.path === control.value.path &&
      target.rows === rows.value &&
      canRemove(target.indices) &&
      matchesConfirmedValues(target.indices, target)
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
        if (
          target.path === control.value.path &&
          canRemove(indices) &&
          (!prompted || matchesConfirmedValues(indices, target))
        ) {
          remove(target.path, indices);
        }
      };
      if (mutation) {
        await mutation.mutateRows(target.indices, commit);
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
    bounds,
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
