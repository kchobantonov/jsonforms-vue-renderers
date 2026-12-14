<template><NumberControlRenderer v-bind="props" /></template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import NumberControlRenderer from './NumberControlRenderer.vue';

const props = defineProps(rendererProps<ControlElement>());
</script>
