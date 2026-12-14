<template>
  <PrimitiveControlRenderer v-bind="$props" kind="null" />
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import PrimitiveControlRenderer from '../overrides/PrimitiveControlRenderer.vue';

defineProps(rendererProps<ControlElement>());
</script>
