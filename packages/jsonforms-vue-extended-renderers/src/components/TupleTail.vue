<template>
  <section
    v-if="!forbiddenTail || tailKeys.length"
    class="jsonforms-tuple-tail"
    :aria-label="tailLabel"
    ref="tailRegion"
    tabindex="-1"
  >
    <header>
      <strong>{{ tailLabel }}</strong>
      <TupleAction
        v-if="!forbiddenTail && !options.disableAdd"
        kind="add"
        :disabled="!canAdd"
        :label="t('tuple.add', 'Add item')"
        @activate="addItem"
      />
    </header>
    <TupleTailFeedback
      :control="control"
      :keys="tailKeys"
      :forbidden="forbiddenTail"
      :reveal="revealRow"
    />
    <p v-if="addError" role="alert" class="jsonforms-tuple-error">{{ addError }}</p>
    <div
      v-for="key in visibleKeys"
      :key="key"
      class="jsonforms-tuple-tail-row"
      :data-tuple-index="key"
      tabindex="-1"
    >
      <TuplePosition v-bind="positionProps" :index="Number(key)" :schema="definition.tail" />
      <TupleAction
        v-if="!options.disableRemove"
        kind="delete"
        :disabled="!canRemove(Number(key))"
        :label="deleteLabel(Number(key))"
        @activate="requestDelete(Number(key), $event)"
      />
    </div>
    <component
      :is="tailPager"
      :page="page"
      :page-size="pageSize"
      :page-count="pageCount"
      :page-sizes="pageSizes"
      :total="tailKeys.length"
      :issues="issues"
      @issue="revealIssue"
      @page="goToPage"
      @size="changePageSize"
    />
    <component v-if="nativeDeleteDialog" :is="nativeDeleteDialog" :removal="removal" />
    <dialog
      v-else
      ref="fallbackDialog"
      :aria-label="removal.confirmation.value.title"
      @cancel.prevent="cancelDelete"
    >
      <p>{{ removal.confirmation.value.message }}</p>
      <div class="jsonforms-tuple-dialog-actions">
        <component
          :is="confirmationButton"
          v-bind="cancelButtonProps"
          autofocus
          @click="cancelDelete"
        >
          {{ removal.confirmation.value.cancel }}
        </component>
        <component :is="confirmationButton" v-bind="acceptButtonProps" @click="confirmDelete">
          {{ removal.confirmation.value.accept }}
        </component>
      </div>
    </dialog>
  </section>
</template>

<script setup lang="ts">
import { useJsonForms, useTranslator, type useJsonFormsControl } from '@jsonforms/vue';
import { computed, inject, nextTick, ref, shallowRef, watch, type Component } from 'vue';
import cloneDeep from 'lodash/cloneDeep';
import isEqual from 'lodash/isEqual';
import CollectionPager from './CollectionPager.vue';
import TupleAction from './TupleAction.vue';
import TuplePosition from './TuplePosition.vue';
import TupleTailFeedback from './TupleTailFeedback.vue';
import type { TuplePositionBinding } from '../util/tupleLayout';
import { TupleActionSurface } from '../util/tupleDialog';
import {
  arrayItemConstraints,
  authoredReferenceSchema,
  containsRemovalGuard,
  useCollectionPages,
  type CollectionRemoveDialogState,
  needsDestructiveConfirmation,
  usePendingEdits,
  prepareTupleAppend,
  resolveTupleValue,
  type tupleDefinition,
  tuplePositionLabel,
} from '@chobantonov/jsonforms-vue-renderer-common';

const props = defineProps<{
  control: ReturnType<typeof useJsonFormsControl>['control']['value'];
  dispatchSchema: ReturnType<typeof useJsonFormsControl>['control']['value']['rootSchema'];
  definition: NonNullable<ReturnType<typeof tupleDefinition>>;
  positionProps: TuplePositionBinding;
  deleteDialog?: Component;
  pager?: Component;
}>();
const control = computed(() => props.control);
const definition = computed(() => props.definition);
const tailPager = computed(() => props.pager ?? CollectionPager);
const t = useTranslator();
const form = useJsonForms();
const pending = usePendingEdits(form);
const local = computed(() => control.value.uischema.options);
const extended = computed(() => control.value.config?.jsonformsExtended);
const options = computed(() => ({ ...control.value.config, ...local.value }));
const data = computed<unknown[]>(() =>
  Array.isArray(control.value.data) ? control.value.data : [],
);
const editable = computed(
  () => control.value.enabled && !control.value.readonly && control.value.visible,
);
const prefixLength = computed(() => definition.value.prefix.length);
const forbiddenTail = computed(
  () => resolveTupleValue(definition.value.tail, control.value.rootSchema) === false,
);
const tailKeys = computed(() =>
  data.value.slice(prefixLength.value).map((_, index) => String(index + prefixLength.value)),
);
const restrict = computed(() => options.value.restrict !== false);
const constraintSchema = computed(() => {
  const { schema, uischema } = control.value;
  return authoredReferenceSchema(props.dispatchSchema, uischema) ?? schema;
});
const bounds = computed(() =>
  restrict.value
    ? arrayItemConstraints(
        constraintSchema.value,
        control.value.rootSchema,
        form.core?.ajv,
        control.value.schema,
      )
    : arrayItemConstraints(undefined),
);
const canAdd = computed(
  () =>
    editable.value &&
    !forbiddenTail.value &&
    !options.value.disableAdd &&
    Math.max(prefixLength.value, data.value.length) < bounds.value.maxItems,
);
const canDelete = computed(
  () => editable.value && !options.value.disableRemove && data.value.length > bounds.value.minItems,
);
const containsGuard = computed(() => {
  if (!restrict.value) return;
  return containsRemovalGuard(form.core?.ajv, constraintSchema.value, control.value.rootSchema);
});
const addError = ref('');
const tailRegion = ref<HTMLElement>();
const fallbackDialog = ref<HTMLDialogElement>();
const actionButtons = inject(TupleActionSurface, undefined);
const confirmation = actionButtons?.confirmation;
const confirmationButton = confirmation ? (actionButtons?.component ?? 'button') : 'button';
const cancelButtonProps = confirmation?.cancel ?? { type: 'button' };
const acceptButtonProps = confirmation?.accept ?? { type: 'button' };
// Only a browser dialog can join the top layer above another browser modal.
const nativeDeleteDialog = computed(() =>
  tailRegion.value?.closest('dialog') ? undefined : props.deleteDialog,
);
interface DeleteRequest {
  index: number;
  source: unknown;
  path: string;
  items: unknown[];
  value: unknown;
}
const deleteRequest = shallowRef<DeleteRequest>();
let deleteTrigger: HTMLElement | undefined;
const removal: CollectionRemoveDialogState = {
  isConfirming: computed(() => !!deleteRequest.value),
  confirmation: computed(() => ({
    title: t.value('confirm.delete.title', 'Delete item?'),
    message: t.value('confirm.delete.message', 'Delete the selected item?'),
    cancel: t.value('confirm.decline', 'Cancel'),
    accept: t.value('confirm.accept', 'Confirm'),
  })),
  restoreFocus,
  confirmRemoval: confirmDelete,
  cancelRemoval: cancelDelete,
};
const path = computed(() => control.value.path);
const pagination = computed(
  () =>
    local.value?.additionalItems?.pagination ?? extended.value?.additionalItems?.pagination ?? true,
);
const {
  page,
  pageSize,
  pageCount,
  pageSizes,
  visibleKeys,
  issues,
  goToPage,
  changePageSize,
  revealIssue,
  revealRow,
  revealIndex,
} = useCollectionPages(tailKeys, pagination, path, pending.resolve, (name) =>
  tailRegion.value?.querySelector<HTMLElement>(`[data-tuple-index="${Number(name)}"]`)?.focus(),
);
const tailLabel = computed(() => t.value('tuple.additionalItems', 'Additional items'));

function write(next: unknown[]) {
  props.positionProps.write(next);
}

function deleteLabel(index: number) {
  const label = tuplePositionLabel(index, t.value);
  return t.value('tuple.delete', `Delete ${label}`, { label }).replace('{label}', label);
}

async function addItem() {
  const sourcePath = path.value;
  if (!(await pending.resolve()) || sourcePath !== path.value || !canAdd.value) return;
  const { prefix, tail } = definition.value;
  const result = prepareTupleAppend(data.value, prefix, tail, control.value.rootSchema);
  if (result.kind === 'missing-prefix') {
    addError.value = t.value('tuple.missingPosition', `Enter Item ${result.position} first.`, {
      position: result.position,
    });
    return;
  }
  if (result.kind === 'missing-initial-type') {
    addError.value = t.value(
      'tuple.initialType',
      'The additional item needs an explicit default or type.',
    );
    return;
  }
  addError.value = '';
  write(result.next);
  revealIndex(result.next.length - prefix.length - 1);
}

function canRemove(index: number) {
  return (
    canDelete.value &&
    index >= prefixLength.value &&
    index < data.value.length &&
    (containsGuard.value?.(data.value, [index]) ?? true)
  );
}

function remove(index: number) {
  if (!canRemove(index)) return;
  const next = data.value.slice();
  next.splice(index, 1);
  write(next);
}

async function requestDelete(index: number, event: MouseEvent) {
  if (deleteRequest.value) return;
  const trigger = event.currentTarget as HTMLElement;
  const target = {
    index,
    source: control.value.data,
    path: path.value,
    items: data.value.slice(),
    value: cloneDeep(data.value[index]),
  };
  if (
    !(await pending.resolve()) ||
    !tailRegion.value?.isConnected ||
    deleteRequest.value ||
    !targetIsCurrent(target)
  )
    return;
  const { config } = control.value;
  if (
    needsDestructiveConfirmation(target.value, 'delete', 'additionalItems', local.value, config)
  ) {
    deleteTrigger = trigger;
    deleteRequest.value = target;
    fallbackDialog.value?.showModal();
  } else remove(index);
}

function targetIsCurrent(target: DeleteRequest) {
  const current = data.value;
  return (
    target.path === path.value &&
    target.source === control.value.data &&
    canRemove(target.index) &&
    target.items.length === current.length &&
    target.items.every((item, index) => Object.is(item, current[index])) &&
    isEqual(target.value, current[target.index])
  );
}

function restoreFocus(event?: Event) {
  event?.preventDefault();
  const target =
    deleteTrigger?.isConnected && !deleteTrigger.matches(':disabled')
      ? deleteTrigger
      : tailRegion.value;
  deleteTrigger = undefined;
  target?.focus({ preventScroll: true });
}

function cancelDelete() {
  if (!deleteRequest.value) return;
  deleteRequest.value = undefined;
  if (fallbackDialog.value?.open) {
    fallbackDialog.value.close();
    void nextTick(() => restoreFocus());
  }
}

function confirmDelete() {
  const target = deleteRequest.value;
  cancelDelete();
  if (target && targetIsCurrent(target)) remove(target.index);
}

watch([path, () => control.value.data], () => {
  addError.value = '';
});
watch(
  () => deleteRequest.value && targetIsCurrent(deleteRequest.value),
  (current) => {
    if (current === false) cancelDelete();
  },
);
</script>

<style scoped>
.jsonforms-tuple-tail {
  margin-block-start: 0.75rem;
  padding-block-start: 0.5rem;
  border-block-start: 1px solid color-mix(in srgb, currentColor 15%, transparent);
}
.jsonforms-tuple-tail header,
.jsonforms-tuple-dialog-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}
.jsonforms-tuple-tail-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}
.jsonforms-tuple-tail-row > :first-child {
  flex: 1 1 12rem;
  min-inline-size: 0;
}
.jsonforms-tuple-error {
  color: var(--jsonforms-error-color, #b42318);
}
</style>
