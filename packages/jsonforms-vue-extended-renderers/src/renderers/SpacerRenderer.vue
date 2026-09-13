<template>
  <div v-if="layout.visible" aria-hidden="true" :style="{ height: height + 'px', flexShrink: 0 }" />
</template>
<script setup lang="ts">
import { type Layout } from '@jsonforms/core';
import { rendererProps, useJsonFormsLayout, type RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';
import merge from 'lodash/merge';
const props = defineProps(rendererProps<Layout>());
const { layout } = useJsonFormsLayout(props as RendererProps<Layout>);
const options = computed(() => merge({}, layout.value.config, layout.value.uischema.options));
const height = computed(() =>
  typeof options.value.height === 'number' && Number.isFinite(options.value.height)
    ? Math.max(0, options.value.height)
    : 32,
);
</script>
