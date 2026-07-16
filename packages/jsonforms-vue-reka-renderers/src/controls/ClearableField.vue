<template>
  <div
    class="jsonforms-reka-clearable-field"
    :class="{
      'jsonforms-reka-clearable-field-trailing': trailing,
      'jsonforms-reka-clearable-field-number': number,
    }"
  >
    <slot />
    <button
      v-if="show"
      type="button"
      class="jsonforms-reka-clear-button"
      :disabled="disabled"
      aria-label="Clear value"
      title="Clear value"
      @mousedown.prevent
      @click.stop="$emit('clear')"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
        <path d="M18 6 6 18M6 6l12 12" />
      </svg>
    </button>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  show: boolean;
  disabled?: boolean;
  trailing?: boolean;
  number?: boolean;
}>();

defineEmits<{ clear: [] }>();
</script>
