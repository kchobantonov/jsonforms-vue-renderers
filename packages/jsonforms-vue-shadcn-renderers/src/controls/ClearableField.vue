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
      <XIcon aria-hidden="true" />
    </Button>
  </div>
</template>

<script setup lang="ts">
import { XIcon } from '@lucide/vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';

defineProps<{ show: boolean; disabled?: boolean; select?: boolean }>();
defineEmits<{ clear: [] }>();
</script>
