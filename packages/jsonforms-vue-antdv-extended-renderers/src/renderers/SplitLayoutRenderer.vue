<template>
  <div v-if="layout.visible" :class="splitterClass" :style="splitterStyle">
    <div
      v-for="(element, index) in layout.uischema.elements"
      :key="`${layout.path}-${index}`"
      :class="panelClass"
    >
      <DispatchRenderer
        :schema="layout.schema"
        :uischema="element"
        :path="layout.path"
        :enabled="layout.enabled"
        :renderers="layout.renderers"
        :cells="layout.cells"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Layout } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsLayout,
  type RendererProps,
} from '@jsonforms/vue';
import { useAntdvLayout } from '@chobantonov/jsonforms-vue-antdv-renderers';
import { computed } from 'vue';

const props = defineProps(rendererProps<Layout>());
const { layout, appliedOptions, styles } = useAntdvLayout(
  useJsonFormsLayout(props as RendererProps<Layout>),
);
const horizontal = computed(() => layout.value.direction === 'row');
const panelClass = computed(() => [
  horizontal.value ? styles.horizontalLayout.item : styles.verticalLayout.item,
  'jsonforms-antdv-split-panel',
]);
const splitterClass = computed(() => [
  horizontal.value ? styles.horizontalLayout.root : styles.verticalLayout.root,
  'jsonforms-antdv-splitter',
  horizontal.value ? 'jsonforms-antdv-splitter-horizontal' : 'jsonforms-antdv-splitter-vertical',
]);
const splitterStyle = computed(() => {
  const height = appliedOptions.value.height ?? appliedOptions.value.minHeight;
  if (!height) return undefined;
  return { minHeight: typeof height === 'number' ? `${height}px` : height };
});
</script>

<style scoped>
.jsonforms-antdv-splitter {
  display: flex;
  gap: 1rem;
  min-width: 0;
}

.jsonforms-antdv-splitter-horizontal {
  flex-direction: row;
}

.jsonforms-antdv-splitter-vertical {
  flex-direction: column;
}

.jsonforms-antdv-split-panel {
  flex: 1 1 0;
  min-width: 0;
  overflow: auto;
  padding: 1rem;
  border: 1px solid #d9d9d9;
  border-radius: 8px;
}

@media (max-width: 760px) {
  .jsonforms-antdv-splitter-horizontal {
    flex-direction: column;
  }
}
</style>
