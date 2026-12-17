<template>
  <VTooltip v-for="action in actions" :key="action.key" location="bottom">
    <template #activator="{ props }">
      <VBtn
        v-bind="props"
        icon
        variant="text"
        elevation="0"
        :size="size"
        :aria-label="action.label"
        :class="action.className"
        :disabled="action.disabled"
        @click.stop="action.run"
      >
        <VIcon class="notranslate" :icon="action.icon" />
      </VBtn>
    </template>
    {{ action.tooltip }}
  </VTooltip>
</template>

<script setup lang="ts">
import { VBtn, VIcon, VTooltip } from 'vuetify/components';
import type { TableRowAction } from './ArrayTableRenderer';

defineProps<{ actions: TableRowAction[]; size?: InstanceType<typeof VBtn>['$props']['size'] }>();
</script>
