<template>
  <span class="jsonforms-password-actions" :class="{ native: !button }">
    <component
      :is="button ?? 'button'"
      v-if="showClear"
      v-bind="appearance"
      class="jsonforms-password-clear"
      :disabled="disabled || readonly"
      :aria-label="clearLabel"
      :title="clearLabel"
      @mousedown.prevent
      @click.stop="emit('clear')"
    >
      <component :is="icons.clear" v-if="icons" aria-hidden="true" />
      <MixedTreeIcon v-else name="x" size="18" />
    </component>
    <component
      :is="button ?? 'button'"
      v-bind="appearance"
      :disabled="disabled"
      :aria-label="revealLabel"
      :aria-controls="id"
      :title="revealLabel"
      @mousedown.prevent
      @click.stop="emit('toggle')"
    >
      <component :is="revealed ? icons.hide : icons.show" v-if="icons" aria-hidden="true" />
      <MixedTreeIcon v-else :name="revealed ? 'eye-off' : 'eye'" size="18" />
    </component>
  </span>
</template>

<script setup lang="ts">
import { computed, type Component } from 'vue';
import MixedTreeIcon from './MixedTreeIcon.vue';

export interface PasswordActionAppearance {
  button?: Component;
  buttonProps?: Record<string, unknown>;
  icons?: Record<'clear' | 'show' | 'hide', Component>;
}

const props = defineProps<
  PasswordActionAppearance & {
    id: string;
    disabled?: boolean;
    readonly?: boolean;
    revealed: boolean;
    showClear: boolean;
    clearLabel: string;
    revealLabel: string;
  }
>();
const emit = defineEmits<{ clear: []; toggle: [] }>();
const appearance = computed(() => ({ type: 'button', ...props.buttonProps }));
</script>

<style scoped>
.jsonforms-password-actions {
  display: inline-flex;
  align-items: center;
  flex: none;
  gap: 0.25rem;
}
.native button {
  display: inline-grid;
  place-items: center;
  inline-size: 2rem;
  block-size: 2rem;
  padding: 0;
  border: 1px solid transparent;
  background: transparent;
  color: inherit;
  cursor: pointer;
}
.native button:focus-visible {
  outline: 2px solid currentColor;
}
.native button:disabled {
  opacity: 0.45;
  cursor: default;
}
.jsonforms-password-clear {
  opacity: var(--jsonforms-password-clear-opacity, 1);
  pointer-events: var(--jsonforms-password-clear-events, auto);
}
</style>
