<template>
  <component :is="frame" :errors="detailErrors" :error-count="detailErrorCount">
    <div class="jsonforms-composite-cell" data-composite-cell>
      <span v-if="typeIndicator" data-composite-type aria-hidden="true">
        {{ typeIndicator }}
      </span>
      <div
        class="jsonforms-composite-summary"
        data-composite-summary
        :data-generated="generated"
        @mousedown.stop
        @click.stop
      >
        <TableLabelSummary
          v-if="labelSummary"
          :label="labelSummary"
          :schema="cell.schema"
          :path="cell.path"
          :renderers="cell.renderers"
        />
        <template v-else>{{ presentation.text }}</template>
      </div>
      <div v-if="hasActions" class="jsonforms-composite-actions">
        <component
          :is="actionButton ?? 'button'"
          v-if="canOpen"
          v-bind="actionProps ?? { type: 'button' }"
          :class="{ 'jsonforms-composite-action-fallback': !actionButton }"
          :aria-label="editName"
          :title="editName"
          @click.stop="openDetail"
        >
          <slot name="edit-icon" />
        </component>
        <component
          :is="actionButton ?? 'button'"
          v-if="showRemove"
          v-bind="removeButtonProps"
          data-composite-remove
          :class="{ 'jsonforms-composite-action-fallback': !actionButton }"
          :aria-label="removeName"
          :title="removeName"
          :disabled="!canRemove"
          @click.stop="requestRemoval"
        >
          <slot name="remove-icon"><span aria-hidden="true">×</span></slot>
        </component>
      </div>
    </div>
    <CompositeDetailDialog
      v-if="open"
      :title="editName"
      :schema="cell.schema"
      :layout="detail"
      :path="cell.path"
      :readonly="readonly"
      :options="cell.uischema.options"
      :row-bound-label="rowBoundLabel"
      :trigger="trigger"
      :detail-buttons="detailButtons"
      @dismiss="open = false"
    />
    <MixedTypeConfirmation
      v-if="confirmation"
      :id="confirmationId"
      operation="delete"
      :surface="confirmationTrigger?.closest('dialog') ? undefined : confirmationSurface"
      :surface-anchor="confirmationTrigger"
      :button="confirmationSurface ? detailButtons?.component : undefined"
      :cancel-props="detailButtons?.cancel"
      :confirm-props="detailButtons?.remove"
      @cancel="cancelRemoval"
      @confirm="acceptRemoval"
    />
  </component>
</template>

<script setup lang="ts">
import { update } from '@jsonforms/core';
import { useDispatch, useJsonForms } from '@jsonforms/vue';
import {
  computed,
  nextTick,
  onBeforeUnmount,
  ref,
  shallowRef,
  toRef,
  useId,
  watch,
  type Component,
} from 'vue';
import {
  canUnsetCompositeProperty,
  needsDestructiveConfirmation,
  type ConfirmationOptions,
  usePendingEdits,
  useCompositeCellSummary,
  type CompositeCell,
} from '@chobantonov/jsonforms-vue-renderer-common';

import CompositeDetailDialog from './CompositeDetailDialog.vue';
import MixedTypeConfirmation from './MixedTypeConfirmation.vue';
import TableLabelSummary from './TableLabelSummary.vue';
import type { RowDetailButtons } from './rowDetailButtons';
import { captureCompositeTarget, isCompositeTargetCurrent } from '../util/compositeTarget';

const props = defineProps<{
  cell: CompositeCell;
  frame: Component;
  actionButton?: Component;
  actionProps?: Record<string, unknown>;
  removeActionProps?: Record<string, unknown>;
  detailButtons?: RowDetailButtons;
  confirmationSurface?: Component;
}>();
const removeButtonProps = computed(() => ({
  ...(props.actionProps ?? { type: 'button' }),
  ...props.removeActionProps,
}));
const {
  canOpen,
  detail,
  detailErrorCount,
  detailErrors,
  editName,
  labelSummary,
  presentation,
  showTypeIndicator,
  translate,
} = useCompositeCellSummary(toRef(props, 'cell'));
const parent = useJsonForms();
const dispatch = useDispatch();
const pending = usePendingEdits(parent);
const open = ref(false);
const trigger = ref<HTMLElement>();
const confirmationId = useId();
const confirmation = shallowRef<ReturnType<typeof captureCompositeTarget>>();
const confirmationTrigger = shallowRef<HTMLElement>();
let alive = true;

const options = computed(() => ({ ...parent.config, ...props.cell.uischema.options }));
const readonly = computed(() => !props.cell.enabled || props.cell.readonly);
const generated = computed(() =>
  !labelSummary.value && presentation.value.generated ? '' : undefined,
);
const typeIndicator = computed(() => {
  if (!showTypeIndicator.value) return;
  const { data, schema } = props.cell;
  if (Array.isArray(data) || schema.type === 'array') return '[]';
  if ((data && typeof data === 'object') || schema.type === 'object') return '{}';
});
const rowBoundLabel = computed(() => !!labelSummary.value && props.cell.uischema.scope === '#');
function canUnset(restrict: boolean) {
  return canUnsetCompositeProperty(
    parent.core?.data,
    parent.core?.schema ?? {},
    props.cell.path,
    restrict,
  );
}
const showRemove = computed(() => {
  return (
    !readonly.value &&
    !parent.readonly &&
    !rowBoundLabel.value &&
    (!labelSummary.value || canOpen.value) &&
    props.cell.data !== undefined &&
    options.value.clearable !== false &&
    canUnset(false)
  );
});
const canRemove = computed(
  () =>
    showRemove.value && !options.value.disableRemove && canUnset(options.value.restrict !== false),
);
const hasActions = computed(() => canOpen.value || showRemove.value);
const removeName = computed(() => {
  const label = props.cell.schema.title ?? translate('composite.summary.details', 'Details');
  return translate('composite.removeLabel', `Remove ${label}`, { label }).replace(
    '{label}',
    () => label,
  );
});

function openDetail(event: MouseEvent) {
  trigger.value = event.currentTarget as HTMLElement;
  open.value = true;
}

function removalCurrent(request: NonNullable<typeof confirmation.value>) {
  return (
    alive &&
    canRemove.value &&
    isCompositeTargetCurrent(request, parent.core?.data, props.cell.path)
  );
}

async function requestRemoval(event: MouseEvent) {
  if (!canRemove.value || confirmation.value) return;
  const button = event.currentTarget as HTMLElement;
  const path = props.cell.path;
  const request = captureCompositeTarget(parent.core?.data, path);
  if (!(await pending.resolve()) || !removalCurrent(request)) return;
  if (
    needsDestructiveConfirmation(
      request.source,
      'delete',
      'compositeCell',
      options.value as ConfirmationOptions,
      parent.config,
    )
  ) {
    confirmationTrigger.value = button;
    confirmation.value = request;
  } else {
    dispatch(update(path, () => undefined));
  }
}

async function cancelRemoval() {
  const button = confirmationTrigger.value;
  confirmation.value = undefined;
  await nextTick();
  button?.focus({ preventScroll: true });
}

function acceptRemoval() {
  const request = confirmation.value;
  confirmation.value = undefined;
  if (request && removalCurrent(request)) dispatch(update(request.path, () => undefined));
}

watch(canOpen, (enabled) => {
  if (!enabled) open.value = false;
});
watch(
  () => confirmation.value && removalCurrent(confirmation.value),
  (current) => {
    if (current === false) confirmation.value = undefined;
  },
);
onBeforeUnmount(() => {
  alive = false;
});
</script>

<style src="./compositeCell.css"></style>
