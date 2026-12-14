<template><FileRenderer v-bind="props" as-cell /></template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import FileRenderer from '../renderers/FileRenderer.vue';

const props = defineProps(rendererProps<ControlElement>());
</script>
