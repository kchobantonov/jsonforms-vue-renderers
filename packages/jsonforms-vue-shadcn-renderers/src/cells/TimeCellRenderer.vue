<template>
  <TemporalCellRenderer v-bind="$props" mode="time" />
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import TemporalCellRenderer from './TemporalCellRenderer.vue';

defineProps(rendererProps<ControlElement>());
</script>
