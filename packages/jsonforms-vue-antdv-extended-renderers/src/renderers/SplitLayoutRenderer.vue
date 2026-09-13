<template><SharedSplitLayoutRenderer v-bind="$props" /></template>
<script setup lang="ts">
import { type Layout } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { SharedSplitLayoutRenderer } from '@chobantonov/jsonforms-vue-extended-renderers';
defineProps(rendererProps<Layout>());
</script>
