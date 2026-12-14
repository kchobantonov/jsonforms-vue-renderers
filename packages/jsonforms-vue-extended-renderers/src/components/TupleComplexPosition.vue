<template>
  <div class="jsonforms-tuple-complex">
    <div v-if="label" class="jsonforms-tuple-complex-label">{{ label }}</div>
    <div ref="summaryElement" class="jsonforms-tuple-complex-summary">
      <span>{{ summary }}</span>
      <span v-if="error" class="jsonforms-tuple-error" role="img" :aria-label="error" :title="error"
        >⚠</span
      >
      <TupleAction
        kind="edit"
        :label="editLabel"
        :disabled="!enabled || !!editorSession"
        @activate="open"
      />
    </div>
    <component
      :is="dialogSurface"
      :open="!!session"
      :title="editLabel"
      :show-clear="showClear"
      :clear-disabled="!canClear"
      :clear-label="t('composite.empty', 'Clear')"
      :clear-title="t('composite.emptyTooltip', 'Clear contents, keeping the object or array.')"
      :cancel-label="cancelLabel"
      :apply-label="applyLabel"
      :apply-disabled="!editable || applying"
      @dismiss="close"
      @after-close="finishClose"
      @apply="apply"
      @clear="clear"
    >
      <div ref="detailContent" class="jsonforms-tuple-detail-content">
        <p v-if="detail.cycle" role="status" class="jsonforms-tuple-layout-diagnostic">
          {{
            t(
              'uischema.registryCycle',
              'This detail refers back to the same control. A generated form is shown.',
            )
          }}
        </p>
        <TupleDetailDraft
          v-if="editorSession"
          :key="editorSession.id"
          ref="editor"
          :layout="detail.layout"
          :schema="schema"
          :path="path"
          :readonly="readonly || !enabled"
        />
        <p v-if="commitError" role="alert" class="jsonforms-tuple-error">{{ commitError }}</p>
      </div>
    </component>
  </div>
</template>

<script setup lang="ts">
import {
  defaultErrorTranslator,
  errorAt,
  getCombinedErrorMessage,
  getI18nKey,
  subErrorsAt,
  type ControlElement,
  type JsonSchema,
} from '@jsonforms/core';
import { useJsonForms, useTranslator } from '@jsonforms/vue';
import { canEmptyCompositeValue } from '@chobantonov/jsonforms-vue-renderer-common';
import isEqual from 'lodash/isEqual';
import { computed, inject, nextTick, ref, shallowRef, useTemplateRef, watch } from 'vue';
import { tupleDetails, tupleValueSummary } from '../util/tupleDetails';
import TupleAction from './TupleAction.vue';
import TupleDetailDraft from './TupleDetailDraft.vue';
import type { TuplePositionOptions } from '../util/tupleLayout';
import { TupleDialogSurface } from '../util/tupleDialog';
import NativeTupleDialog from './NativeTupleDialog.vue';

const props = defineProps<{
  schema: JsonSchema;
  rootSchema: JsonSchema;
  uischema: ControlElement;
  path: string;
  value: unknown;
  fallbackLabel: string;
  enabled: boolean;
  readonly: boolean;
  commitError?: string;
  positionOptions?: TuplePositionOptions;
  commit: (value: unknown) => boolean;
}>();
const emit = defineEmits<{ dismiss: [] }>();
const form = useJsonForms();
const t = useTranslator();
const dialogSurface = inject(TupleDialogSurface, NativeTupleDialog);
const summaryElement = useTemplateRef('summaryElement');
const detailContent = ref<HTMLDivElement>();
const editor = ref<InstanceType<typeof TupleDetailDraft>>();
type DetailSession = { id: symbol; path: string; value: unknown };
const session = shallowRef<DetailSession>();
const editorSession = shallowRef<DetailSession>();
const applying = ref(false);
const detail = computed(() =>
  tupleDetails(props.schema, props.rootSchema, props.path, props.uischema, form.uischemas ?? []),
);
const label = computed(() => {
  const ui = detail.value.presentation;
  const fallback =
    typeof ui.label === 'string' ? ui.label : (props.schema.title ?? props.fallbackLabel);
  return ui.label === false
    ? ''
    : t.value(getI18nKey(props.schema, ui, props.path, 'label'), fallback);
});
const editLabel = computed(() => {
  const name = label.value || props.fallbackLabel;
  return t.value('composite.edit', `Edit ${name}`, { label: name }).replace('{label}', () => name);
});
const summary = computed(() =>
  tupleValueSummary(props.value, detail.value.presentation.options?.summary, t.value),
);
const error = computed(() => {
  const core = form.core;
  if (!core) return '';
  const errors = [
    ...errorAt(props.path, props.schema)(core),
    ...subErrorsAt(props.path, props.schema)(core),
  ];
  return getCombinedErrorMessage(
    errors,
    form.i18n?.translateError ?? defaultErrorTranslator,
    t.value,
    props.schema,
    detail.value.presentation,
    props.path,
  );
});
const editable = computed(() => props.enabled && !props.readonly);
const options = computed<TuplePositionOptions>(() => ({
  ...form.config,
  ...props.positionOptions,
  ...detail.value.presentation.options,
}));
const showClear = computed(() => options.value.showEmptyButton === true);
const applyLabel = computed(() => {
  const key = options.value.okLabel;
  return key ? t.value(key, key) : t.value('composite.apply', 'Apply');
});
const cancelLabel = computed(() => {
  const key = options.value.cancelLabel;
  return key ? t.value(key, key) : t.value('composite.cancel', 'Cancel');
});
const canClear = computed(
  () => editable.value && !applying.value && permitsEmpty(editor.value?.value()),
);

function permitsEmpty(previous: unknown) {
  return (
    !options.value.disableRemove &&
    canEmptyCompositeValue(
      previous,
      props.schema,
      props.rootSchema,
      form.core?.ajv,
      options.value.restrict !== false,
    )
  );
}

function open() {
  if (!props.enabled || editorSession.value) return;
  const target = { id: Symbol(), path: props.path, value: props.value };
  session.value = target;
  editorSession.value = target;
}

function close() {
  if (!session.value) return;
  session.value = undefined;
  // Finish the native change event before the field's input ref is cleared.
  const content = detailContent.value;
  const focused = (content?.getRootNode() as Document | ShadowRoot | undefined)?.activeElement;
  if (focused instanceof HTMLElement && content?.contains(focused)) focused.blur();
  editor.value?.cancel();
  emit('dismiss');
}

async function finishClose() {
  // Let input components process the change from blur before removing the draft.
  await nextTick();
  if (session.value) return;
  editorSession.value = undefined;
  await nextTick();
  summaryElement.value?.querySelector('button')?.focus({ preventScroll: true });
}

function clear() {
  if (!canClear.value) return;
  const previous = editor.value?.value();
  editor.value?.replace(Array.isArray(previous) ? [] : {}, () => permitsEmpty(previous));
}

function isCurrent(target: DetailSession) {
  return (
    editable.value &&
    session.value === target &&
    target.path === props.path &&
    Object.is(target.value, props.value)
  );
}

async function apply() {
  const target = session.value;
  const draft = editor.value;
  if (!target || !draft || applying.value || !isCurrent(target)) return;
  applying.value = true;
  try {
    if (!(await draft.resolve()) || !isCurrent(target) || !draft.canCommit()) return;
    const next = draft.value();
    if (!draft.changed() || isEqual(target.value, next) || props.commit(next)) close();
  } finally {
    applying.value = false;
  }
}

watch([() => props.path, () => props.value, () => props.enabled, () => props.rootSchema], close);
</script>

<style scoped>
.jsonforms-tuple-complex-label {
  font-weight: 500;
}
.jsonforms-tuple-complex-summary {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.jsonforms-tuple-error {
  color: var(--jsonforms-error-color, #b42318);
}
</style>
