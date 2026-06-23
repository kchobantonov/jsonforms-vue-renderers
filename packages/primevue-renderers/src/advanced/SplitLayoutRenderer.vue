<template>
  <Splitter
    v-if="layout.visible"
    :layout="horizontal ? 'horizontal' : 'vertical'"
    :style="splitterStyle"
    class="jsonforms-primevue-splitter"
  >
    <SplitterPanel
      v-for="(element, index) in layout.uischema.elements"
      :key="`${layout.path}-${index}`"
      :size="100 / layout.uischema.elements.length"
      :min-size="5"
    >
      <div class="jsonforms-primevue-splitter-panel">
        <DispatchRenderer
          :schema="layout.schema"
          :uischema="element"
          :path="layout.path"
          :enabled="layout.enabled"
          :renderers="layout.renderers"
          :cells="layout.cells"
        />
      </div>
    </SplitterPanel>
  </Splitter>
</template>

<script setup lang="ts">
import type { Layout } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsLayout,
  type RendererProps,
} from '@jsonforms/vue';
import Splitter from 'primevue/splitter';
import SplitterPanel from 'primevue/splitterpanel';
import { computed } from 'vue';
import { usePrimeVueLayout } from '../util';

const props = defineProps(rendererProps<Layout>());
const { layout, appliedOptions } = usePrimeVueLayout(
  useJsonFormsLayout(props as RendererProps<Layout>),
);
const horizontal = computed(() => layout.value.direction === 'row');
const splitterStyle = computed(() => {
  if (horizontal.value) return undefined;
  const height = appliedOptions.value.height ?? appliedOptions.value.minHeight;
  return height ? { minHeight: typeof height === 'number' ? `${height}px` : height } : undefined;
});
</script>

<style scoped>
.jsonforms-primevue-splitter-panel {
  height: 100%;
  overflow: auto;
  padding: 1rem;
}
</style>
