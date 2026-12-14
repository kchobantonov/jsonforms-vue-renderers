<template>
  <div class="jsonforms-password-field">
    <div v-if="segments" class="jsonforms-password-code">
      <span
        v-for="index in segments"
        :key="index"
        class="jsonforms-password-segment"
        :data-active="active === index - 1 ? '' : undefined"
        aria-hidden="true"
      >
        {{ characters[index - 1] }}
      </span>
      <input
        v-bind="inputProps()"
        class="jsonforms-password-code-input"
        autocomplete="one-time-code"
        @input="changeCode"
        @select="updateCaret"
        @keyup="updateCaret"
        @focus="updateCaret"
        @blur="active = undefined"
      />
    </div>
    <slot
      v-else
      :input="inputProps()"
      :revealed="revealed"
      :reveal-label="revealLabel"
      :clear-label="clearLabel"
      :toggle-reveal="toggleReveal"
    >
      <input v-bind="inputProps()" class="jsonforms-password-input" @input="changeCode" />
    </slot>
    <div v-if="segments || !actionsInInput" class="jsonforms-password-actions">
      <button
        type="button"
        :disabled="disabled"
        :aria-label="revealLabel"
        :aria-controls="id"
        :title="revealLabel"
        @mousedown.prevent
        @click="toggleReveal"
      >
        <MixedTreeIcon :name="revealed ? 'eye-off' : 'eye'" size="18" />
      </button>
      <button
        v-if="clearable && value"
        type="button"
        :disabled="disabled || readonly"
        :aria-label="clearLabel"
        :title="clearLabel"
        @mousedown.prevent
        @click="$emit('clear')"
      >
        <MixedTreeIcon name="x" size="18" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import { computed, mergeProps, ref, useAttrs, watch } from 'vue';
import MixedTreeIcon from './MixedTreeIcon.vue';

defineOptions({ inheritAttrs: false });
const props = defineProps<{
  id: string;
  path: string;
  value: string;
  segments?: number;
  disabled?: boolean;
  readonly?: boolean;
  clearable?: boolean;
  actionsInInput?: boolean;
}>();
const emit = defineEmits<{ change: [string]; clear: [] }>();
const attrs = useAttrs();
const t = useTranslator();
const revealed = ref(false);
const active = ref<number>();
const characters = computed(() =>
  Array.from(props.value, (character) => (revealed.value ? character : '•')),
);
const revealLabel = computed(() =>
  revealed.value
    ? t.value('password.hide', 'Hide password')
    : t.value('password.show', 'Show password'),
);
const clearLabel = computed(() => t.value('control.clearValue', 'Clear value'));
function toggleReveal() {
  if (!props.disabled) revealed.value = !revealed.value;
}
function inputProps() {
  return mergeProps(attrs, {
    id: props.id,
    type: revealed.value ? 'text' : 'password',
    value: props.value,
    disabled: props.disabled,
    readonly: props.readonly,
  });
}

watch([() => props.path, () => props.disabled], () => {
  revealed.value = false;
});

function updateCaret(event: Event) {
  const input = event.target as HTMLInputElement;
  const index = Array.from(input.value.slice(0, input.selectionStart ?? 0)).length;
  active.value = Math.min(index, (props.segments ?? 1) - 1);
}
function changeCode(event: Event) {
  const input = event.target as HTMLInputElement;
  emit('change', input.value);
  updateCaret(event);
}
</script>

<style scoped>
.jsonforms-password-field,
.jsonforms-password-actions,
.jsonforms-password-code {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  min-width: 0;
}
.jsonforms-password-field > :first-child {
  flex: 1;
  min-width: 0;
}
.jsonforms-password-actions button {
  display: inline-grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 0.25rem;
  background: transparent;
  color: inherit;
  cursor: pointer;
}
.jsonforms-password-actions button:focus-visible {
  outline: 2px solid currentColor;
}
.jsonforms-password-actions button:disabled {
  opacity: 0.45;
  cursor: default;
}
.jsonforms-password-code {
  position: relative;
  width: fit-content;
  max-width: 100%;
  overflow: auto;
}
.jsonforms-password-code-input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
  background: transparent;
  color: transparent;
  caret-color: transparent;
}
.jsonforms-password-code-input::selection {
  background: transparent;
}
.jsonforms-password-segment {
  display: grid;
  flex: 0 0 2rem;
  height: 2.25rem;
  place-items: center;
  border: 1px solid color-mix(in srgb, currentColor 45%, transparent);
  border-radius: 0.25rem;
}
.jsonforms-password-segment[data-active] {
  outline: 2px solid currentColor;
  outline-offset: -2px;
}
</style>
