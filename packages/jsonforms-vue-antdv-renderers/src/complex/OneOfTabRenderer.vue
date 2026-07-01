<template>
  <OneOfRenderer v-bind="$props" />
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import OneOfRenderer from './OneOfRenderer.vue';

defineProps(rendererProps<ControlElement>());
</script>
