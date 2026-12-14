<template>
  <CollectionDetailDialog
    :title="title"
    :options="geometry"
    :buttons="detailButtons"
    @dismiss="close"
    @keydown.stop
  >
    <p v-if="stale" role="status">
      {{
        t(
          'composite.detailConflict',
          'This value changed. Close and reopen its details to edit the latest value.',
        )
      }}
    </p>
    <TupleDetailDraft
      ref="draft"
      :schema="schema"
      :layout="layout"
      :path="targetPath"
      :readonly="readonly || stale"
    />
    <MixedTypeConfirmation
      v-if="confirmation"
      :id="confirmationId"
      operation="delete"
      @cancel="confirmation = undefined"
      @confirm="acceptDiscard"
    />
    <template #actions>
      <DetailDialogAction
        v-if="showClear"
        kind="clear"
        :buttons="detailButtons"
        :label="actionLabel('emptyLabel', 'composite.empty', 'Clear')"
        :hint="clearTooltip"
        :disabled="!canClear || !!confirmation"
        @activate="discard('clear')"
      />
      <DetailDialogAction
        v-if="showRemove"
        kind="remove"
        :buttons="detailButtons"
        :label="actionLabel('removeLabel', 'composite.remove', 'Remove')"
        :hint="removeTooltip"
        :disabled="!canMutate || !!confirmation"
        @activate="discard('remove')"
      />
      <DetailDialogAction
        kind="cancel"
        :buttons="detailButtons"
        :label="actionLabel('cancelLabel', 'composite.cancel', 'Cancel')"
        :hint="cancelTooltip"
        @activate="close"
      />
      <DetailDialogAction
        v-if="!readonly"
        kind="apply"
        :buttons="detailButtons"
        :label="actionLabel('okLabel', 'composite.apply', 'Apply')"
        :hint="applyTooltip"
        :disabled="stale || applying || !!confirmation"
        @activate="apply"
      />
    </template>
  </CollectionDetailDialog>
</template>

<script setup lang="ts">
import { resolveData, update, type JsonSchema, type UISchemaElement } from '@jsonforms/core';
import { useDispatch, useJsonForms, useTranslator } from '@jsonforms/vue';
import cloneDeep from 'lodash/cloneDeep';
import isEqual from 'lodash/isEqual';
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, useId, watch } from 'vue';
import {
  canEmptyCompositeValue,
  canUnsetCompositeProperty,
  needsDestructiveConfirmation,
  type ConfirmationOptions,
  usePendingEdits,
  type DetailDialogOptions,
} from '@chobantonov/jsonforms-vue-renderer-common';

import CollectionDetailDialog from './CollectionDetailDialog.vue';
import DetailDialogAction from './DetailDialogAction.vue';
import MixedTypeConfirmation from './MixedTypeConfirmation.vue';
import TupleDetailDraft from './TupleDetailDraft.vue';
import type { RowDetailButtons } from './rowDetailButtons';

type DiscardAction = 'clear' | 'remove';

const props = defineProps<{
  title: string;
  schema: JsonSchema;
  layout: UISchemaElement;
  path: string;
  readonly: boolean;
  rowBoundLabel?: boolean;
  options?: Record<string, unknown>;
  trigger?: HTMLElement;
  detailButtons?: RowDetailButtons;
}>();
const emit = defineEmits<{ dismiss: [] }>();
const t = useTranslator();
const parent = useJsonForms();
const dispatch = useDispatch();
const targetPath = props.path;
const source = resolveData(parent.core?.data, targetPath);
const rootSchema = parent.core?.schema;
const snapshot = cloneDeep(source);
const schemaSnapshot = cloneDeep(props.schema);
const draft = ref<InstanceType<typeof TupleDetailDraft>>();
const confirmationId = useId();
const confirmation = shallowRef<{ action: DiscardAction; previous: unknown }>();
const applying = ref(false);
let alive = true;

const geometry = computed<DetailDialogOptions>(() => ({
  ...parent.config?.jsonformsExtended?.dialog,
  ...(props.options?.dialog as DetailDialogOptions | undefined),
}));
const stale = computed(() => {
  const value = resolveData(parent.core?.data, targetPath);
  return (
    targetPath !== props.path ||
    !isEqual(rootSchema, parent.core?.schema) ||
    !isEqual(schemaSnapshot, props.schema) ||
    !Object.is(source, value) ||
    !isEqual(snapshot, value)
  );
});
const options = computed(() => ({ ...parent.config, ...props.options }));
const value = computed(() => draft.value?.value());
const root = computed(() => parent.core?.schema ?? {});
const canMutate = computed(
  () =>
    !props.readonly &&
    !parent.readonly &&
    !stale.value &&
    !applying.value &&
    !options.value.disableRemove,
);
const showClear = computed(() => !props.rowBoundLabel && options.value.showEmptyButton === true);
const canClear = computed(() => canMutate.value && permitsEmpty(value.value));
const permitsUnset = computed(
  () =>
    options.value.clearable !== false &&
    canUnsetCompositeProperty(
      parent.core?.data,
      root.value,
      targetPath,
      options.value.restrict !== false,
    ),
);
const showRemove = computed(
  () =>
    !props.rowBoundLabel &&
    options.value.showRemoveButton === true &&
    value.value !== undefined &&
    permitsUnset.value,
);
watch(canMutate, (enabled) => {
  if (!enabled) confirmation.value = undefined;
});
const clearTooltip = computed(() =>
  t.value('composite.emptyTooltip', 'Clear contents, keeping the object or array.'),
);
const removeTooltip = computed(() =>
  t.value('composite.removeTooltip', 'Remove this value from the form data.'),
);
const cancelTooltip = computed(() =>
  t.value('composite.cancelTooltip', 'Discard changes and close.'),
);
const applyTooltip = computed(() => t.value('composite.applyTooltip', 'Apply changes and close.'));

function actionLabel(
  option: 'okLabel' | 'cancelLabel' | 'emptyLabel' | 'removeLabel',
  key: string,
  fallback: string,
) {
  const authored = options.value[option];
  return typeof authored === 'string' ? t.value(authored, authored) : t.value(key, fallback);
}
function canDiscard(action: DiscardAction) {
  return (
    alive &&
    canMutate.value &&
    (action === 'clear' ? showClear.value && canClear.value : showRemove.value)
  );
}

function permitsEmpty(previous: unknown) {
  return canEmptyCompositeValue(
    previous,
    props.schema,
    root.value,
    parent.core?.ajv,
    options.value.restrict !== false,
  );
}

function replace(action: DiscardAction, previous: unknown) {
  if (!canDiscard(action) || !isEqual(value.value, previous)) return;
  const next = action === 'remove' ? undefined : Array.isArray(previous) ? [] : {};
  draft.value?.replace(
    next,
    () =>
      !options.value.disableRemove &&
      (action === 'remove' ? permitsUnset.value : permitsEmpty(previous)),
  );
}

function discard(action: DiscardAction) {
  if (!canDiscard(action) || confirmation.value) return;
  draft.value?.cancel();
  const previous = cloneDeep(value.value);
  if (
    needsDestructiveConfirmation(
      previous,
      'delete',
      'compositeCell',
      options.value as ConfirmationOptions,
      parent.config,
    )
  ) {
    confirmation.value = { action, previous };
  } else {
    replace(action, previous);
  }
}

function acceptDiscard() {
  const pending = confirmation.value;
  confirmation.value = undefined;
  if (pending) replace(pending.action, pending.previous);
}

function close() {
  if (!alive) return;
  alive = false;
  confirmation.value = undefined;
  draft.value?.cancel();
  emit('dismiss');
  void nextTick(() => props.trigger?.focus());
}
async function apply() {
  const editor = draft.value;
  const canApply = () =>
    alive && !props.readonly && !parent.readonly && !stale.value && !confirmation.value;
  if (!editor || applying.value || !canApply()) return;
  applying.value = true;
  try {
    if (!(await editor.resolve()) || !canApply() || !editor.canCommit()) return;
    const next = editor.value();
    if (!isEqual(snapshot, next)) dispatch(update(targetPath, () => cloneDeep(next)));
    close();
  } finally {
    applying.value = false;
  }
}
usePendingEdits(parent).register({
  isBlocked: () => alive,
  cancel: close,
  handlesTargetReplacement: true,
});
onBeforeUnmount(() => {
  alive = false;
  draft.value?.cancel();
});
</script>

<style src="./rowDetail.css"></style>
