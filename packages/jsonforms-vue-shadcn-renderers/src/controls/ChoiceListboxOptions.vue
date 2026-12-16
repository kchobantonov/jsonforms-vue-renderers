<template>
  <ListboxContent :id="id" :aria-label="label">
    <ListboxItem
      v-for="option in options"
      :key="option.value"
      :value="option.value"
      :disabled="option.disabled"
      :aria-disabled="option.disabled || undefined"
      class="jsonforms-shadcn-select-item"
    >
      <ListboxItemIndicator><CheckIcon aria-hidden="true" /></ListboxItemIndicator>
      {{ option.label }}
    </ListboxItem>
  </ListboxContent>
  <div v-if="!options.length" class="jsonforms-shadcn-select-item" role="status">
    {{ emptyMessage }}
  </div>
</template>

<script setup lang="ts">
import { CheckIcon } from '@lucide/vue';
import { ListboxContent, ListboxItem, ListboxItemIndicator } from 'reka-ui';

defineProps<{
  id: string;
  label: string;
  options: { value: string; label: string; disabled: boolean }[];
  emptyMessage: string;
}>();
</script>
