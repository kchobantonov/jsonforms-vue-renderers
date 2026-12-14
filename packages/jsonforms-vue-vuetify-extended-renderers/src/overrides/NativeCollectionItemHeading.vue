<template>
  <span class="jsonforms-vuetify-collection-heading" :data-array-item="index">
    <VAvatar
      v-if="!hideAvatar"
      size="40"
      aria-label="Index"
      data-array-item-avatar
      :color="active ? 'primary' : undefined"
    >
      {{ index + 1 }}
    </VAvatar>
    <span class="text-truncate" :class="labelClass" :title="label">{{ label }}</span>
    <ContainerValidationIndicator :element="element" :path="path" kind="item" />
  </span>
</template>
<script setup lang="ts">
import { ContainerValidationIndicator } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { UISchemaElement } from '@jsonforms/core';
import { VAvatar } from 'vuetify/components';

defineProps<{
  index: number;
  element: UISchemaElement;
  path: string;
  label: string;
  labelClass?: string;
  hideAvatar?: boolean;
  active?: boolean;
}>();
</script>
<style scoped>
.jsonforms-vuetify-collection-heading {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  min-inline-size: 0;
  max-inline-size: 100%;
}
.jsonforms-vuetify-collection-heading > .v-avatar,
.jsonforms-vuetify-collection-heading > :deep([data-validation-kind]) {
  flex-shrink: 0;
}
</style>
