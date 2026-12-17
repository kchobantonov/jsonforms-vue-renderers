<template>
  <span class="jsonforms-list-detail-item-label" :class="labelClass">{{ label }}</span>
  <ContainerValidationIndicator :element="detail" :path="itemPath" kind="item" />
</template>

<script setup lang="ts">
import { composePaths, type UISchemaElement } from '@jsonforms/core';
import { computed, type HTMLAttributes } from 'vue';
import ContainerValidationIndicator from './ContainerValidationIndicator.vue';

const props = defineProps<{
  label: string;
  labelClass?: HTMLAttributes['class'];
  detail: UISchemaElement;
  collectionPath: string;
  index: number;
}>();
const itemPath = computed(() => composePaths(props.collectionPath, String(props.index)));
</script>

<style scoped>
.jsonforms-list-detail-item-label {
  min-inline-size: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
