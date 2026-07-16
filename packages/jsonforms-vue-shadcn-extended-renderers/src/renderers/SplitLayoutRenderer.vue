<template>
  <div v-if="layout.visible" ref="splitter" :class="splitterClass" :style="splitterStyle">
    <template v-for="(element, index) in layout.uischema.elements" :key="`${layout.path}-${index}`">
      <div :class="panelClass" :style="panelStyle(index)">
        <DispatchRenderer
          :schema="layout.schema"
          :uischema="element"
          :path="layout.path"
          :enabled="layout.enabled"
          :renderers="layout.renderers"
          :cells="layout.cells"
        />
      </div>
      <div
        v-if="index < layout.uischema.elements.length - 1"
        class="jsonforms-shadcn-split-divider"
        role="separator"
        :aria-orientation="horizontal ? 'vertical' : 'horizontal'"
        tabindex="0"
        @pointerdown="startResize(index, $event)"
        @keydown="resizeWithKeyboard(index, $event)"
      />
    </template>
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
import { computed, ref, watch } from 'vue';

const props = defineProps(rendererProps<Layout>());
const { layout, appliedOptions, styles } = useShadcnLayout(
  useJsonFormsLayout(props as RendererProps<Layout>),
);
const horizontal = computed(() => layout.value.direction === 'row');
const splitter = ref<HTMLElement>();
const sizes = ref<number[]>([]);
const resetSizes = () => {
  const count = layout.value.uischema.elements.length || 1;
  sizes.value = Array.from({ length: count }, () => 100 / count);
};
watch(() => layout.value.uischema.elements.length, resetSizes, { immediate: true });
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
  if (horizontal.value) return undefined;
  const toSize = (value: unknown) =>
    typeof value === 'number' ? `${value}px` : typeof value === 'string' ? value : undefined;
  return {
    height: toSize(appliedOptions.value.height),
    minHeight: toSize(appliedOptions.value.minHeight),
  };
});
const panelStyle = (index: number) => ({ flexBasis: `${sizes.value[index] ?? 0}%` });
const resize = (index: number, deltaPercent: number) => {
  const first = sizes.value[index] + deltaPercent;
  const second = sizes.value[index + 1] - deltaPercent;
  if (first < 1 || second < 1) return;
  sizes.value[index] = first;
  sizes.value[index + 1] = second;
};
const startResize = (index: number, event: PointerEvent) => {
  event.preventDefault();
  const start = horizontal.value ? event.clientX : event.clientY;
  const total = horizontal.value ? splitter.value?.clientWidth : splitter.value?.clientHeight;
  if (!total) return;
  const initial = [...sizes.value];
  const move = (next: PointerEvent) => {
    sizes.value = [...initial];
    resize(index, (((horizontal.value ? next.clientX : next.clientY) - start) / total) * 100);
  };
  const stop = () => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', stop);
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', stop, { once: true });
};
const resizeWithKeyboard = (index: number, event: KeyboardEvent) => {
  const decrease = horizontal.value ? event.key === 'ArrowLeft' : event.key === 'ArrowUp';
  const increase = horizontal.value ? event.key === 'ArrowRight' : event.key === 'ArrowDown';
  if (!decrease && !increase) return;
  event.preventDefault();
  resize(index, increase ? 2 : -2);
};
</script>

<style scoped>
.jsonforms-shadcn-splitter {
  display: flex;
  min-width: 0;
}

.jsonforms-shadcn-splitter-horizontal {
  flex-direction: row;
}

.jsonforms-shadcn-splitter-vertical {
  flex-direction: column;
}

.jsonforms-shadcn-split-panel {
  flex: 0 0 auto;
  min-width: 0;
  overflow: auto;
  padding: 1rem;
  border: 1px solid var(--jsonforms-shadcn-border, #cbd5e1);
  border-radius: 8px;
}

.jsonforms-shadcn-split-divider {
  flex: 0 0 0.5rem;
  position: relative;
  background: transparent;
  touch-action: none;
}

.jsonforms-shadcn-split-divider::after {
  content: '';
  position: absolute;
  inset: 20% calc(50% - 1px);
  width: 2px;
  border-radius: 999px;
  background: var(--jsonforms-shadcn-border, #cbd5e1);
}

.jsonforms-shadcn-splitter-horizontal > .jsonforms-shadcn-split-divider {
  cursor: col-resize;
}
.jsonforms-shadcn-splitter-vertical > .jsonforms-shadcn-split-divider {
  cursor: row-resize;
}
.jsonforms-shadcn-splitter-vertical > .jsonforms-shadcn-split-divider::after {
  inset: calc(50% - 1px) 20%;
  width: auto;
  height: 2px;
}
</style>
