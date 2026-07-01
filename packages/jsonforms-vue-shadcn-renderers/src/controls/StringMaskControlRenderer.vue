<template>
  <StringControlRenderer v-bind="$props" />
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import StringControlRenderer from './StringControlRenderer.vue';

defineProps(rendererProps<ControlElement>());
</script>
