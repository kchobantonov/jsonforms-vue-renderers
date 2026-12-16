<template>
  <PopoverTrigger as-child>
    <Button
      type="button"
      variant="ghost"
      class="schedule-picker-trigger"
      size="icon"
      :disabled="disabled"
      :aria-label="label"
    >
      <Clock3Icon aria-hidden="true" />
    </Button>
  </PopoverTrigger>
</template>

<script setup lang="ts">
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { PopoverTrigger } from '@jsonforms-vue-shadcn-ui/popover';
import { Clock3Icon } from '@lucide/vue';

defineProps<{ label: string; disabled: boolean }>();
</script>

<style scoped>
.schedule-picker-trigger {
  position: absolute;
  inset-inline-start: 0.25rem;
  inset-block: 0;
  margin-block: auto;
  inline-size: 2rem;
  block-size: 2rem;
}
</style>
