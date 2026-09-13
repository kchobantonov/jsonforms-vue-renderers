<template>
  <Splitter
    v-if="layout.visible"
    :layout="horizontal ? 'horizontal' : 'vertical'"
    :style="splitterStyle"
    :class="splitterClass"
  >
    <SplitterPanel
      v-for="(element, index) in layout.uischema.elements"
      :key="`${layout.path}-${index}`"
      :size="100 / layout.uischema.elements.length"
      :min-size="5"
    >
      <div :class="panelClass">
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
import { usePrimeVueLayout } from '@chobantonov/jsonforms-vue-primevue-renderers';
import Splitter from 'primevue/splitter';
import SplitterPanel from 'primevue/splitterpanel';
import { computed } from 'vue';
import { splitCssSize } from '@chobantonov/jsonforms-vue-extended-renderers';

const props = defineProps(rendererProps<Layout>());
const { layout, appliedOptions, styles } = usePrimeVueLayout(
  useJsonFormsLayout(props as RendererProps<Layout>),
);
const horizontal = computed(() => layout.value.direction === 'row');
const panelClass = computed(() => [
  horizontal.value ? styles.horizontalLayout.item : styles.verticalLayout.item,
  'jsonforms-primevue-split-panel',
]);
const splitterClass = computed(() => [
  horizontal.value ? styles.horizontalLayout.root : styles.verticalLayout.root,
  'jsonforms-primevue-splitter',
]);
const splitterStyle = computed(() => {
  if (horizontal.value) return undefined;
  return {
    height: splitCssSize(appliedOptions.value.height) ?? '20rem',
    minHeight: splitCssSize(appliedOptions.value.minHeight),
  };
});
</script>

<style scoped>
.jsonforms-primevue-split-panel {
  height: 100%;
  overflow: auto;
  padding: 1rem;
}
</style>
