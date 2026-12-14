<template>
  <BooleanCellRenderer v-bind="$props" toggle />
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import BooleanCellRenderer from './BooleanCellRenderer.vue';

defineProps(rendererProps<ControlElement>());
</script>
