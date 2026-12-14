<template>
  <div
    v-if="layout.visible"
    class="jsonforms-spacer"
    aria-hidden="true"
    :style="{ '--jsonforms-spacer-size': size }"
  />
</template>
<script setup lang="ts">
import { type Layout } from '@jsonforms/core';
import { rendererProps, useJsonFormsLayout, type RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';
import merge from 'lodash/merge';
import { spacerDimension } from '@chobantonov/jsonforms-vue-renderer-common';
const props = defineProps(rendererProps<Layout>());
const { layout } = useJsonFormsLayout(props as RendererProps<Layout>);
const options = computed(() => merge({}, layout.value.config, layout.value.uischema.options));
const size = computed(() => {
  const height = options.value.height;
  const fallback = typeof height === 'number' && Number.isFinite(height) ? Math.max(0, height) : 32;
  const dimension = spacerDimension(layout.value.uischema, fallback);
  return typeof dimension === 'number' ? `${dimension}px` : dimension;
});
</script>

<style>
.jsonforms-spacer {
  height: var(--jsonforms-spacer-size);
  flex-shrink: 0;
}
</style>
