<template>
  <slot v-if="layout.visible" :orientation="orientation">
    <hr class="jsonforms-separator" :aria-orientation="orientation" />
  </slot>
</template>
<script setup lang="ts">
import { type Layout } from '@jsonforms/core';
import { rendererProps, useJsonFormsLayout, type RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';

const props = defineProps(rendererProps<Layout>());
const { layout } = useJsonFormsLayout(props as RendererProps<Layout>);
const orientation = computed<'vertical' | 'horizontal'>(() =>
  layout.value.uischema.options?.vertical === true ? 'vertical' : 'horizontal',
);
</script>

<style>
.jsonforms-separator[aria-orientation='vertical'] {
  height: 100%;
  margin: 0;
  inset-block-start: auto;
}
</style>

<style scoped>
hr[aria-orientation='vertical'] {
  box-sizing: border-box;
  width: 1px;
  border: 0;
  border-inline-start: 1px solid currentColor;
  opacity: 0.3;
}
</style>
