<template>
  <div ref="workspace" class="mixed-tree-split" :style="{ '--mixed-tree-width': `${width}%` }">
    <slot name="tree" />
    <div
      class="mixed-tree-splitter"
      role="separator"
      tabindex="0"
      :aria-label="t('mixed.resize', 'Resize tree pane')"
      :aria-controls="treePaneId"
      aria-orientation="vertical"
      :aria-valuemin="minimum"
      :aria-valuemax="maximum"
      :aria-valuenow="Math.round(width)"
      @pointerdown="startResize"
      @pointermove="resize"
      @keydown.left.prevent="move(-5)"
      @keydown.right.prevent="move(5)"
      @keydown.home.prevent="width = minimum"
      @keydown.end.prevent="width = maximum"
    />
    <slot name="detail" />
  </div>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import { ref, useTemplateRef } from 'vue';

const props = defineProps<{ initialWidth: number; treePaneId?: string }>();
const minimum = 15;
const maximum = 70;
const width = ref(props.initialWidth);
const workspace = useTemplateRef<HTMLElement>('workspace');
const t = useTranslator();

function direction() {
  return workspace.value && getComputedStyle(workspace.value).direction === 'rtl' ? -1 : 1;
}

function setWidth(value: number) {
  width.value = Math.min(maximum, Math.max(minimum, value));
}

function move(step: number) {
  setWidth(width.value + step * direction());
}

function startResize(event: PointerEvent) {
  if (event.button !== 0) return;
  event.preventDefault();
  const handle = event.currentTarget as HTMLElement;
  handle.focus({ preventScroll: true });
  handle.setPointerCapture(event.pointerId);
}

function resize(event: PointerEvent) {
  const handle = event.currentTarget as HTMLElement;
  const rect = workspace.value?.getBoundingClientRect();
  if (!rect?.width || !handle.hasPointerCapture(event.pointerId)) return;
  const offset = direction() === 1 ? event.clientX - rect.left : rect.right - event.clientX;
  setWidth((offset / rect.width) * 100);
}
</script>

<style scoped>
.mixed-tree-split {
  display: grid;
  grid-template-columns: var(
    --mixed-tree-columns,
    minmax(0, var(--mixed-tree-width)) 6px minmax(0, 1fr)
  );
  min-width: 0;
}

.mixed-tree-splitter {
  cursor: col-resize;
  touch-action: none;
  z-index: 1;
}
</style>
