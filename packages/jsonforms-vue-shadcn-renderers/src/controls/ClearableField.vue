<template>
  <div
    class="jsonforms-shadcn-clearable-field group relative w-full"
    :class="{ 'jsonforms-shadcn-clearable-field-select': select }"
  >
    <slot />
    <Button
      v-if="show"
      type="button"
      variant="ghost"
      size="icon-xs"
      class="jsonforms-shadcn-clear-button"
      :disabled="disabled"
      aria-label="Clear value"
      @mousedown.prevent
      @click="$emit('clear')"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
        <path d="M18 6 6 18M6 6l12 12" />
      </svg>
    </Button>
  </div>
</template>

<script setup lang="ts">
import { Button } from '../components/ui/button';

defineProps<{ show: boolean; disabled?: boolean; select?: boolean }>();
defineEmits<{ clear: [] }>();
</script>
