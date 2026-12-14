<template>
  <DurationRenderer v-bind="$props" as-cell />
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import DurationRenderer from '../renderers/DurationRenderer.vue';

defineProps(rendererProps<ControlElement>());
</script>
