<template>
  <div class="jsonforms-native-detail-panes" :style="{ '--detail-table-size': percentage + '%' }">
    <div
      :id="primaryPaneId"
      class="jsonforms-detail-table-region"
      :class="{ 'jsonforms-native-detail-primary-pane': visible && !stacked }"
    >
      <slot />
    </div>
    <div
      v-if="resizable"
      class="jsonforms-detail-splitter"
      role="separator"
      tabindex="0"
      :aria-label="label"
      :aria-controls="primaryPaneId"
      :aria-orientation="orientation === 'bottom' ? 'horizontal' : 'vertical'"
      :aria-valuenow="Math.round(percentage)"
      :aria-valuemin="minSize"
      :aria-valuemax="maxSize"
      @keydown="resizeWithKeyboard"
      @pointerdown="start"
      @pointermove="move"
      @lostpointercapture="drag = undefined"
    />
    <slot v-if="visible" name="details" />
  </div>
</template>

<script setup lang="ts">
import { ref, useId } from 'vue';

import { defaultDetailPaneSizes, type DetailPaneOptions } from '../util/detailPaneOptions';

const props = withDefaults(defineProps<DetailPaneOptions>(), defaultDetailPaneSizes);
const primaryPaneId = useId();
const percentage = ref(props.initialSize);
const drag = ref<{ start: number; pointer: number; size: number; percentage: number }>();

function direction() {
  return props.orientation === 'right' &&
    props.container &&
    getComputedStyle(props.container).direction === 'rtl'
    ? -1
    : 1;
}
function setSize(next: number) {
  percentage.value = Math.max(props.minSize, Math.min(props.maxSize, next));
}
function position(event: PointerEvent) {
  return props.orientation === 'bottom' ? event.clientY : event.clientX;
}
function start(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0 || !props.container) return;
  event.preventDefault();
  const size =
    props.orientation === 'bottom' ? props.container.clientHeight : props.container.clientWidth;
  if (!size) return;
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  drag.value = {
    start: position(event),
    pointer: event.pointerId,
    size,
    percentage: percentage.value,
  };
}
function move(event: PointerEvent) {
  const active = drag.value;
  if (active?.pointer !== event.pointerId) return;
  setSize(active.percentage + ((position(event) - active.start) * direction() * 100) / active.size);
}
function resizeWithKeyboard(event: KeyboardEvent) {
  const keys =
    props.orientation === 'bottom' ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
  const step = keys.indexOf(event.key);
  if (step < 0 && event.key !== 'Home' && event.key !== 'End') return;
  event.preventDefault();
  if (event.key === 'Home') setSize(props.minSize);
  else if (event.key === 'End') setSize(props.maxSize);
  else setSize(percentage.value + (step === 0 ? -3 : 3) * direction());
}
</script>

<style scoped>
.jsonforms-native-detail-primary-pane {
  flex: 0 1 var(--detail-table-size);
  min-inline-size: 0;
}
</style>
