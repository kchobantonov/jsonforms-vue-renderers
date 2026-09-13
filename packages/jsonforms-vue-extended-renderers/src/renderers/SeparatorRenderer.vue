<template><hr v-if="layout.visible" /></template>
<script setup lang="ts">
import { type Layout } from '@jsonforms/core';
import { rendererProps, useJsonFormsLayout, type RendererProps } from '@jsonforms/vue';

const props = defineProps(rendererProps<Layout>());
const { layout } = useJsonFormsLayout(props as RendererProps<Layout>);
</script>
