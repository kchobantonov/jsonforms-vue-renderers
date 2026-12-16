<template>
  <TemporalControlRenderer v-bind="$props" mode="date-time" />
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import TemporalControlRenderer from './TemporalControlRenderer.vue';

defineProps(rendererProps<ControlElement>());
</script>
