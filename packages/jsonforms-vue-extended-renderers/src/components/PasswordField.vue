<template>
  <div ref="field" class="jsonforms-password-field">
    <slot v-if="segments && $slots.code" name="code" :input="inputProps()" :revealed="revealed" />
    <div v-else-if="segments" class="jsonforms-password-code">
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
      :actions="actions"
    >
      <input v-bind="inputProps()" class="jsonforms-password-input" @input="changeCode" />
    </slot>
    <PasswordActions v-if="segments || !actionsInInput" v-bind="actions" />
  </div>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import { computed, mergeProps, nextTick, ref, useAttrs, watch } from 'vue';
import PasswordActions, { type PasswordActionAppearance } from './PasswordActions.vue';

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
  actionAppearance?: PasswordActionAppearance;
}>();
const emit = defineEmits<{ change: [string]; clear: [] }>();
const attrs = useAttrs();
const field = ref<HTMLDivElement | null>(null);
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
const actions = computed(() => ({
  ...props.actionAppearance,
  id: props.id,
  disabled: props.disabled,
  readonly: props.readonly,
  revealed: revealed.value,
  showClear: !!(props.clearable && props.value && !props.disabled && !props.readonly),
  revealLabel: revealLabel.value,
  clearLabel: clearLabel.value,
  onToggle: toggleReveal,
  onClear: clear,
}));
function clear() {
  if (!actions.value.showClear) return;
  emit('clear');
  inputElement()?.focus();
}

function inputElement() {
  return field.value?.querySelector<HTMLInputElement>('input:not([aria-hidden="true"])');
}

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

watch(
  () => !!props.segments,
  async () => {
    const input = inputElement();
    if (!input) return;
    const root = input.getRootNode() as Document | ShadowRoot;
    if (root.activeElement !== input) return;
    const { selectionStart, selectionEnd, selectionDirection } = input;

    await nextTick();
    const replacement = inputElement();
    if (!replacement || replacement === input || replacement.disabled) return;
    if (root.activeElement && root.activeElement !== input.ownerDocument.body) return;
    replacement.focus({ preventScroll: true });
    replacement.setSelectionRange(selectionStart, selectionEnd, selectionDirection ?? undefined);
    syncCaret(replacement);
  },
);

function updateCaret(event: Event) {
  syncCaret(event.target as HTMLInputElement);
}

function syncCaret(input: HTMLInputElement) {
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
@media (hover: hover) {
  .jsonforms-password-field {
    --jsonforms-password-clear-opacity: 0;
    --jsonforms-password-clear-events: none;
  }
  .jsonforms-password-field:is(:hover, :focus-within) {
    --jsonforms-password-clear-opacity: 1;
    --jsonforms-password-clear-events: auto;
  }
}
.jsonforms-password-field,
.jsonforms-password-code {
  display: flex;
  align-items: center;
  gap: 0.375rem;
}
.jsonforms-password-field > :first-child {
  flex: 1;
  min-width: 0;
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
}
.jsonforms-password-segment[data-active] {
  outline: 2px solid currentColor;
  outline-offset: -2px;
}
</style>
