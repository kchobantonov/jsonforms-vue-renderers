<template>
  <img v-if="layout.visible && src" :src="src" :alt="alt" style="max-width: 100%; height: auto" />
</template>
<script setup lang="ts">
import { type Layout } from '@jsonforms/core';
import { rendererProps, useJsonFormsLayout, type RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';
import merge from 'lodash/merge';
const props = defineProps(rendererProps<Layout>());
const { layout } = useJsonFormsLayout(props as RendererProps<Layout>);
const options = computed(() => merge({}, layout.value.config, layout.value.uischema.options));
const src = computed(() => (typeof options.value.src === 'string' ? options.value.src : ''));
const alt = computed(() => (typeof options.value.alt === 'string' ? options.value.alt : ''));
</script>
