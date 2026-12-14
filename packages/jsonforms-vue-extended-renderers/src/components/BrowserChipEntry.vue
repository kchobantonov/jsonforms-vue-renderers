<template>
  <select v-if="finite" v-bind="attributes" value="" @change="choose">
    <option value="" disabled>{{ attributes.placeholder }}</option>
    <option
      v-for="choice in choices"
      :key="choice.id"
      :value="choice.id"
      :disabled="choice.disabled"
    >
      {{ choice.label }}
    </option>
  </select>
  <input
    v-else
    v-bind="attributes"
    :value="draft"
    @input="emit('draft', ($event.currentTarget as HTMLInputElement).value)"
    @keydown="emit('keydown', $event)"
  />
</template>

<script setup lang="ts">
import type { ChipEntryProps } from './chipEntry';

defineProps<ChipEntryProps>();
const emit = defineEmits<{
  draft: [value: string];
  choose: [id: string];
  keydown: [event: KeyboardEvent];
}>();

function choose(event: Event) {
  const select = event.currentTarget as HTMLSelectElement;
  emit('choose', select.value);
  select.value = '';
}
</script>

<style scoped>
input,
select {
  box-sizing: border-box;
  width: 100%;
  min-block-size: 2.25rem;
  padding: 0.35rem 0.55rem;
  background: var(--jsonforms-chip-surface, transparent);
  border: 1px solid color-mix(in srgb, currentColor 42%, transparent);
  border-radius: var(--ant-border-radius, 0.35rem);
}

input:disabled,
select:disabled {
  opacity: 0.6;
}
</style>
