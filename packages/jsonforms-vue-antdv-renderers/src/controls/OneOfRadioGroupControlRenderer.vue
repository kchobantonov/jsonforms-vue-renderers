<template><RadioRenderer v-bind="props" one-of /></template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import RadioRenderer from './RadioGroupControlRenderer.vue';

const props = defineProps(rendererProps<ControlElement>());
</script>
