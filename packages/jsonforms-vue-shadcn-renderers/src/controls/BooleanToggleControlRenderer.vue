<template>
  <BooleanControlRenderer v-bind="$props" toggle />
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import BooleanControlRenderer from './BooleanControlRenderer.vue';

defineProps(rendererProps<ControlElement>());
</script>
