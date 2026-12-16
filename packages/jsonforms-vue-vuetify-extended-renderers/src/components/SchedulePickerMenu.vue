<template>
  <VMenu
    :model-value="open"
    :capture-focus="captureFocus"
    :close-on-content-click="false"
    location="bottom start"
    @update:model-value="emit('update:open', $event)"
  >
    <template #activator="{ props }">
      <VBtn
        v-bind="props"
        type="button"
        size="x-small"
        variant="text"
        icon="mdi-clock-outline"
        :disabled="disabled"
        :aria-label="label"
      />
    </template>
    <VCard class="schedule-picker-surface">
      <slot />
    </VCard>
  </VMenu>
</template>

<script setup lang="ts">
import { VBtn, VCard, VMenu } from 'vuetify/components';

withDefaults(
  defineProps<{ open: boolean; disabled: boolean; label: string; captureFocus?: boolean }>(),
  { captureFocus: true },
);
const emit = defineEmits<{ 'update:open': [open: boolean] }>();
</script>

<style scoped>
.schedule-picker-surface {
  --jsonforms-cron-surface: rgb(var(--v-theme-surface));
  --jsonforms-cron-color: rgb(var(--v-theme-on-surface));
  --jsonforms-cron-error: rgb(var(--v-theme-error));
  --jsonforms-duration-surface: rgb(var(--v-theme-surface));
  --jsonforms-duration-color: rgb(var(--v-theme-on-surface));
  --jsonforms-duration-error: rgb(var(--v-theme-error));
}
</style>
