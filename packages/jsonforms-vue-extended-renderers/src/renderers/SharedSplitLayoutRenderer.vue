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
        class="jsonforms-shared-split-divider"
        role="separator"
        :aria-orientation="horizontal ? 'vertical' : 'horizontal'"
        tabindex="0"
        :aria-label="`Resize pane ${index + 1}`"
        :aria-valuenow="Math.round(sizes[index])"
        :aria-valuemin="1"
        :aria-valuemax="sizes[index] + sizes[index + 1] - 1"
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
import merge from 'lodash/merge';
import { splitCssSize } from '../util/layoutState';
import { computed, ref, watch, onBeforeUnmount } from 'vue';

const props = defineProps(rendererProps<Layout>());
const { layout } = useJsonFormsLayout(props as RendererProps<Layout>);
const appliedOptions = computed(() =>
  merge({}, layout.value.config, layout.value.uischema.options),
);
const styles = { horizontalLayout: { root: '', item: '' }, verticalLayout: { root: '', item: '' } };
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
  'jsonforms-shared-split-panel',
]);
const splitterClass = computed(() => [
  horizontal.value ? styles.horizontalLayout.root : styles.verticalLayout.root,
  'jsonforms-shared-splitter',
  horizontal.value ? 'jsonforms-shared-splitter-horizontal' : 'jsonforms-shared-splitter-vertical',
]);
const splitterStyle = computed(() => {
  if (horizontal.value) return undefined;
  const toSize = splitCssSize;
  return {
    height: toSize(appliedOptions.value.height) ?? '20rem',
    minHeight: toSize(appliedOptions.value.minHeight),
  };
});
const panelStyle = (index: number) => ({ flex: `${sizes.value[index] ?? 0} 1 0` });
const resize = (index: number, deltaPercent: number) => {
  const delta = Math.max(
    1 - sizes.value[index],
    Math.min(sizes.value[index + 1] - 1, deltaPercent),
  );
  const first = sizes.value[index] + delta;
  const second = sizes.value[index + 1] - delta;
  sizes.value[index] = first;
  sizes.value[index + 1] = second;
};
let stopDragging: (() => void) | undefined;
onBeforeUnmount(() => stopDragging?.());
const startResize = (index: number, event: PointerEvent) => {
  stopDragging?.();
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
    window.removeEventListener('pointercancel', stop);
    stopDragging = undefined;
  };
  stopDragging = stop;
  window.addEventListener('pointercancel', stop, { once: true });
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
.jsonforms-shared-splitter {
  display: flex;
  min-width: 0;
}

.jsonforms-shared-splitter-horizontal {
  flex-direction: row;
}

.jsonforms-shared-splitter-vertical {
  flex-direction: column;
}

.jsonforms-shared-split-panel {
  box-sizing: border-box;
  min-height: 0;
  min-width: 0;
  overflow: auto;
  padding: 1rem;
  border: 1px solid var(--jsonforms-shared-border, #cbd5e1);
  border-radius: 8px;
}

.jsonforms-shared-split-divider {
  flex: 0 0 0.5rem;
  position: relative;
  background: transparent;
  touch-action: none;
}

.jsonforms-shared-split-divider::after {
  content: '';
  position: absolute;
  inset: 20% calc(50% - 1px);
  width: 2px;
  border-radius: 999px;
  background: var(--jsonforms-shared-border, #cbd5e1);
}

.jsonforms-shared-splitter-horizontal > .jsonforms-shared-split-divider {
  cursor: col-resize;
}
.jsonforms-shared-splitter-vertical > .jsonforms-shared-split-divider {
  cursor: row-resize;
}
.jsonforms-shared-splitter-vertical > .jsonforms-shared-split-divider::after {
  inset: calc(50% - 1px) 20%;
  width: auto;
  height: 2px;
}
</style>
