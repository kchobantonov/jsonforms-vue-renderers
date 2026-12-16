<template>
  <div
    ref="field"
    class="jsonforms-chips"
    v-bind="fieldAttributes"
    @focusin="$emit('focus')"
    @focusout="blur"
  >
    <ul v-if="tokens.length" class="jsonforms-chip-list" :aria-label="control.label">
      <li v-for="token in tokens" :key="token.index" class="jsonforms-chip">
        <span :id="token.feedbackId" v-if="token.error" role="status" class="jsonforms-chip-error">
          {{ token.error }}
        </span>
        <span :class="{ 'jsonforms-invalid-chip': token.error }">{{ token.label }}</span>
        <ArrayChoiceAction
          v-if="!disabled"
          kind="compact"
          :buttons="buttons"
          :label="removeLabel(token.label)"
          :disabled="!canRemoveAt(token.index)"
          :aria-describedby="token.feedbackId"
          @click="remove(token, $event)"
        />
      </li>
    </ul>
    <span v-else-if="inspectReadonly">{{ t('arrayChoices.empty', 'No values') }}</span>

    <div v-if="!inspectReadonly" class="jsonforms-chip-entry">
      <div ref="entry" class="jsonforms-chip-editor">
        <component
          :is="entrySurface"
          :finite="finite"
          :draft="draft"
          :choices="entryChoices"
          :attributes="entryAttributes"
          @draft="draft = $event"
          @choose="choose"
          @keydown="handleKey"
        />
      </div>
      <template v-if="!finite">
        <ArrayChoiceAction
          kind="add"
          :buttons="buttons"
          :label="t('arrayChoices.add', 'Add')"
          :disabled="!accepts(draftValue)"
          @click="addDraft"
        />
      </template>
      <ArrayChoiceAction
        v-if="canClear"
        kind="compact"
        :buttons="buttons"
        :label="t('control.clearValue', 'Clear value')"
        class="jsonforms-chip-clear"
        @mousedown.prevent
        @click="clearAll"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { JsonSchema } from '@jsonforms/core';
import { useTranslator } from '@jsonforms/vue';
import {
  computed,
  nextTick,
  onMounted,
  ref,
  toRef,
  useTemplateRef,
  watch,
  watchPostEffect,
  type Component,
} from 'vue';
import {
  isReadonlyInputDisabled,
  useArrayChoiceValidation,
  type ArrayChoiceField,
  displayImported,
  useArrayChoiceModel,
} from '@chobantonov/jsonforms-vue-renderer-common';

import ArrayChoiceAction from './ArrayChoiceAction.vue';
import BrowserChipEntry from './BrowserChipEntry.vue';
import type { ArrayChoiceButtons } from './arrayChoiceButtons';
import type { ChipEntryProps } from './chipEntry';

type Token = { index: number; label: string; error: string; feedbackId?: string };
const props = defineProps<{
  control: ArrayChoiceField;
  dispatchSchema?: JsonSchema;
  buttons?: ArrayChoiceButtons;
  entryComponent?: Component;
  describedBy?: string;
  options: {
    restrict?: boolean;
    clearable?: boolean;
    trim?: boolean;
    focus?: boolean;
    placeholder?: string;
  };
}>();
const emit = defineEmits<{ change: [values: unknown[]]; focus: []; blur: [] }>();
const t = useTranslator();
const { values, disabled, canResize, canRemoveAt, canClear, clear } = useArrayChoiceModel(
  toRef(props, 'control'),
  toRef(props, 'options'),
  (values) => emit('change', values),
  () => props.dispatchSchema,
);
const inputId = computed(() => props.control.id + '-input');
const inspectReadonly = computed(
  () => props.control.readonly && !isReadonlyInputDisabled(props.control),
);
const { itemSchema, message } = useArrayChoiceValidation(toRef(props, 'control'));
const finite = computed(() => !!(itemSchema.value?.enum || itemSchema.value?.oneOf));
const editable = computed(
  () => props.control.data === undefined || Array.isArray(props.control.data),
);
const canAdd = computed(() => editable.value && canResize(values.value.length + 1));
const choices = computed(() =>
  (props.control.options ?? []).flatMap(({ value, label }, index) =>
    typeof value === 'string' ? [{ id: String(index), value, label }] : [],
  ),
);
const draft = ref('');
const draftValue = computed(() => (props.options.trim ? draft.value.trim() : draft.value));
const entry = useTemplateRef<HTMLDivElement>('entry');
const field = useTemplateRef<HTMLDivElement>('field');
const tokens = computed<Token[]>(() =>
  values.value.map((value, index) => {
    const choice = choices.value.find((item) => item.value === value);
    const label = choice?.label ?? displayImported(value);
    const error = message(index);
    return {
      index,
      label,
      error,
      feedbackId: error ? inputId.value + '-chip-' + index + '-error' : undefined,
    };
  }),
);
const entryPlaceholder = computed(
  () =>
    props.options.placeholder ??
    (finite.value
      ? t.value('enum.select', 'Select a value')
      : t.value('chips.addPlaceholder', 'Type a value and press Enter')),
);
const entryAttributes = computed<ChipEntryProps['attributes']>(() => ({
  id: inputId.value,
  placeholder: entryPlaceholder.value,
  'aria-label': props.control.label,
  'aria-invalid': !!props.control.errors || tokens.value.some(({ error }) => !!error),
  'aria-describedby': props.describedBy,
  disabled: !canAdd.value,
  autofocus: props.options.focus,
}));
const fieldAttributes = computed(() =>
  inspectReadonly.value
    ? {
        id: inputId.value,
        tabindex: 0,
        role: 'group',
        'aria-label': props.control.label,
        'aria-invalid': entryAttributes.value['aria-invalid'],
        'aria-describedby': props.describedBy,
      }
    : { tabindex: -1 },
);

const entryChoices = computed(() =>
  choices.value.map(({ id, value, label }) => ({ id, label, disabled: !accepts(value) })),
);

// The browser picker can open inside a top-layer modal without a separate portal.
const entrySurface = computed(() =>
  finite.value && entry.value?.closest('dialog')
    ? BrowserChipEntry
    : (props.entryComponent ?? BrowserChipEntry),
);

function entryElement() {
  return entry.value?.querySelector<HTMLElement>(
    'button[role="combobox"], input:not([type="hidden"]), select',
  );
}

watchPostEffect(() => {
  const editor = entryElement();
  if (!editor || entrySurface.value === BrowserChipEntry) return;
  const {
    'aria-label': label,
    'aria-invalid': invalid,
    'aria-describedby': description,
  } = entryAttributes.value;
  editor.setAttribute('aria-label', label);
  editor.setAttribute('aria-invalid', String(invalid));
  if (description) editor.setAttribute('aria-describedby', description);
});
onMounted(() => {
  if (!props.options.focus) return;
  if (inspectReadonly.value) field.value?.focus();
  else if (props.entryComponent && canAdd.value) entryElement()?.focus();
});

watch(inspectReadonly, async (readonly) => {
  if (!field.value?.matches(':focus-within')) return;
  await nextTick();
  (readonly || !canAdd.value ? field.value : entryElement())?.focus();
});

watch([() => props.control.path, () => props.control.data, disabled], () => {
  draft.value = '';
});

function accepts(value: string) {
  return (
    canAdd.value &&
    (value !== '' || finite.value) &&
    (!finite.value || choices.value.some((choice) => choice.value === value)) &&
    (!props.control.schema.uniqueItems || !values.value.includes(value))
  );
}

function add(value: string) {
  if (!accepts(value)) return;
  emit('change', [...values.value, value]);
  draft.value = '';
}

function addDraft() {
  add(draftValue.value);
}

function choose(id: unknown) {
  const choice = choices.value.find((item) => item.id === id);
  if (choice) add(choice.value);
}

function handleKey(event: KeyboardEvent) {
  if (finite.value || event.isComposing || event.key !== 'Enter') return;
  event.preventDefault();
  addDraft();
}

function removeLabel(label: string) {
  return t
    .value('arrayChoices.remove', 'Remove {label}', { label })
    .replace('{label}', () => label);
}

async function remove(token: Token, event: MouseEvent) {
  if (!canRemoveAt(token.index) || tokens.value[token.index] !== token) return;
  const button = event.currentTarget as HTMLButtonElement;
  const { index } = token;
  emit('change', [...values.value.slice(0, index), ...values.value.slice(index + 1)]);
  await nextTick();
  if (!button.isConnected || button.disabled) entryElement()?.focus();
}

async function clearAll() {
  if (!canClear.value) return;
  clear();
  draft.value = '';
  await nextTick();
  (canAdd.value ? entryElement() : field.value)?.focus();
}

function blur(event: FocusEvent) {
  if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null))
    emit('blur');
}
</script>

<style scoped>
.jsonforms-chips {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.jsonforms-chip-list,
.jsonforms-chip-entry {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  padding: 0;
  margin: 0;
}

.jsonforms-chip {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
  padding-inline: 0.45rem;
  border-radius: var(--ant-border-radius, 0.35rem);
  background: color-mix(in srgb, currentColor 9%, transparent);
  overflow-wrap: anywhere;
  max-inline-size: 100%;
}

.jsonforms-chip-error {
  flex-basis: 100%;
  color: var(--jsonforms-chip-error, #b91c1c);
  font-size: var(--ant-font-size-sm, 0.85em);
}

.jsonforms-invalid-chip {
  color: var(--jsonforms-chip-error, #b91c1c);
}

.jsonforms-chip-editor {
  flex: 1;
  min-inline-size: min(10rem, 100%);
}

.jsonforms-chip-clear {
  opacity: 0;
  pointer-events: none;
}

.jsonforms-chips:focus-within .jsonforms-chip-clear,
.jsonforms-chips:hover .jsonforms-chip-clear {
  opacity: 1;
  pointer-events: auto;
}
</style>
