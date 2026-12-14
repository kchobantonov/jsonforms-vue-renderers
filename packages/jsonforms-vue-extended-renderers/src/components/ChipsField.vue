<template>
  <div ref="field" class="jsonforms-chips" tabindex="-1" @focusin="$emit('focus')" @focusout="blur">
    <ul v-if="tokens.length" class="jsonforms-chip-list" :aria-label="control.label">
      <li v-for="token in tokens" :key="token.index" class="jsonforms-chip">
        <span :id="token.feedbackId" v-if="token.error" role="status" class="jsonforms-chip-error">
          {{ token.error }}
        </span>
        <span :class="{ 'jsonforms-invalid-chip': token.error }">{{ token.label }}</span>
        <button
          v-if="!disabled"
          type="button"
          :disabled="!canRemove"
          :aria-label="removeLabel(token.label)"
          :aria-describedby="token.feedbackId"
          @click="remove(token, $event)"
        >
          <span aria-hidden="true">×</span>
        </button>
      </li>
    </ul>

    <div class="jsonforms-chip-entry">
      <select v-if="finite" ref="entry" v-bind="entryAttributes" value="" @change="choose">
        <option value="" disabled>{{ entryPlaceholder }}</option>
        <option
          v-for="choice in choices"
          :key="choice.id"
          :value="choice.id"
          :disabled="!accepts(choice.value)"
        >
          {{ choice.label }}
        </option>
      </select>
      <template v-else>
        <input ref="entry" v-model="draft" v-bind="entryAttributes" @keydown="handleKey" />
        <button type="button" :disabled="!accepts(draftValue)" @click="addDraft">
          {{ t('arrayChoices.add', 'Add') }}
        </button>
      </template>
      <button
        v-if="canClear"
        type="button"
        class="jsonforms-chip-clear"
        :aria-label="t('control.clearValue', 'Clear value')"
        @mousedown.prevent
        @click="clearAll"
      >
        <span aria-hidden="true">×</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import { computed, nextTick, ref, toRef, useTemplateRef, watch } from 'vue';
import {
  useArrayChoiceValidation,
  type ArrayChoiceField,
  displayImported,
  useArrayChoiceModel,
} from '@chobantonov/jsonforms-vue-renderer-common';

type Token = { index: number; label: string; error: string; feedbackId?: string };
const props = defineProps<{
  control: ArrayChoiceField;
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
const { values, disabled, canResize, canClear, clear } = useArrayChoiceModel(
  toRef(props, 'control'),
  toRef(props, 'options'),
  (values) => emit('change', values),
);
const inputId = computed(() => props.control.id + '-input');
const { itemSchema, message } = useArrayChoiceValidation(toRef(props, 'control'));
const finite = computed(() => !!(itemSchema.value?.enum || itemSchema.value?.oneOf));
const editable = computed(
  () => props.control.data === undefined || Array.isArray(props.control.data),
);
const canAdd = computed(() => editable.value && canResize(values.value.length + 1));
const canRemove = computed(() => values.value.length > 0 && canResize(values.value.length - 1));
const choices = computed(() =>
  (props.control.options ?? []).flatMap(({ value, label }, index) =>
    typeof value === 'string' ? [{ id: String(index), value, label }] : [],
  ),
);
const draft = ref('');
const draftValue = computed(() => (props.options.trim ? draft.value.trim() : draft.value));
const entry = useTemplateRef<HTMLInputElement | HTMLSelectElement>('entry');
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
const entryAttributes = computed(() => ({
  id: inputId.value,
  placeholder: entryPlaceholder.value,
  'aria-label': props.control.label,
  'aria-invalid': !!props.control.errors || tokens.value.some(({ error }) => !!error),
  'aria-describedby': props.describedBy,
  disabled: !canAdd.value,
  autofocus: props.options.focus,
}));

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

function choose(event: Event) {
  const select = event.currentTarget as HTMLSelectElement;
  const choice = choices.value.find(({ id }) => id === select.value);
  if (choice) add(choice.value);
  select.value = '';
}

function handleKey(event: KeyboardEvent) {
  if (event.isComposing || event.key !== 'Enter') return;
  event.preventDefault();
  addDraft();
}

function removeLabel(label: string) {
  return t
    .value('arrayChoices.remove', 'Remove {label}', { label })
    .replace('{label}', () => label);
}

async function remove(token: Token, event: MouseEvent) {
  if (!canRemove.value || tokens.value[token.index] !== token) return;
  const button = event.currentTarget as HTMLButtonElement;
  const { index } = token;
  emit('change', [...values.value.slice(0, index), ...values.value.slice(index + 1)]);
  await nextTick();
  if (!button.isConnected || button.disabled) entry.value?.focus();
}

async function clearAll() {
  if (!canClear.value) return;
  clear();
  draft.value = '';
  await nextTick();
  (entry.value?.disabled ? field.value : entry.value)?.focus();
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
  border-radius: 0.35rem;
  background: color-mix(in srgb, currentColor 9%, transparent);
  overflow-wrap: anywhere;
  max-inline-size: 100%;
}

.jsonforms-chip-error {
  flex-basis: 100%;
  color: var(--jsonforms-chip-error, #b91c1c);
  font-size: 0.85em;
}

.jsonforms-invalid-chip {
  color: var(--jsonforms-chip-error, #b91c1c);
}

.jsonforms-chip-entry :is(input, select) {
  flex: 1;
  min-inline-size: min(10rem, 100%);
  width: auto;
}

.jsonforms-chip-entry :is(input, select, button) {
  min-block-size: 2.25rem;
  padding: 0.35rem 0.55rem;
  background: var(--jsonforms-chip-surface, transparent);
  border: 1px solid color-mix(in srgb, currentColor 42%, transparent);
  border-radius: 0.35rem;
}

.jsonforms-chip button {
  padding-inline: 0.25rem;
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

.jsonforms-chips :disabled {
  opacity: 0.6;
}
</style>
