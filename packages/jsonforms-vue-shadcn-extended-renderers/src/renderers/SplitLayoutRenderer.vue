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
import { useShadcnLayout } from '@chobantonov/jsonforms-vue-shadcn-renderers';
import { computed } from 'vue';

const props = defineProps(rendererProps<Layout>());
const { layout, appliedOptions, styles } = useShadcnLayout(
  useJsonFormsLayout(props as RendererProps<Layout>),
);
const horizontal = computed(() => layout.value.direction === 'row');
const panelClass = computed(() => [
  horizontal.value ? styles.horizontalLayout.item : styles.verticalLayout.item,
  'jsonforms-shadcn-split-panel',
]);
const splitterClass = computed(() => [
  horizontal.value ? styles.horizontalLayout.root : styles.verticalLayout.root,
  'jsonforms-shadcn-splitter',
  horizontal.value ? 'jsonforms-shadcn-splitter-horizontal' : 'jsonforms-shadcn-splitter-vertical',
]);
const splitterStyle = computed(() => {
  const height = appliedOptions.value.height ?? appliedOptions.value.minHeight;
  if (!height) return undefined;
  return { minHeight: typeof height === 'number' ? `${height}px` : height };
});
</script>

<style scoped>
.jsonforms-shadcn-splitter {
  display: flex;
  gap: 1rem;
  min-width: 0;
}

.jsonforms-shadcn-splitter-horizontal {
  flex-direction: row;
}

.jsonforms-shadcn-splitter-vertical {
  flex-direction: column;
}

.jsonforms-shadcn-split-panel {
  flex: 1 1 0;
  min-width: 0;
  overflow: auto;
  padding: 1rem;
  border: 1px solid var(--jsonforms-shadcn-border, #cbd5e1);
  border-radius: 8px;
}

@media (max-width: 760px) {
  .jsonforms-shadcn-splitter-horizontal {
    flex-direction: column;
  }
}
</style>
