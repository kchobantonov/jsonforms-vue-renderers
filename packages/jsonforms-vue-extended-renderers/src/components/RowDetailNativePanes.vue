<template>
  <div class="jsonforms-native-detail-panes" :style="{ '--detail-table-size': percentage + '%' }">
    <div class="jsonforms-detail-table-region"><slot /></div>
    <div
      v-if="resizable"
      class="jsonforms-detail-splitter"
      role="separator"
      tabindex="0"
      :aria-label="label"
      :aria-orientation="orientation === 'bottom' ? 'horizontal' : 'vertical'"
      :aria-valuenow="Math.round(percentage)"
      :aria-valuemin="25"
      :aria-valuemax="75"
      @keydown="resizeWithKeyboard"
      @pointerdown="start"
      @pointermove="move"
      @lostpointercapture="drag = undefined"
    />
    <slot v-if="visible" name="details" />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';

const props = defineProps<{
  visible: boolean;
  orientation: 'right' | 'bottom';
  resizable: boolean;
  label: string;
  container?: HTMLElement;
}>();
const percentage = ref(60);
const drag = ref<{ start: number; pointer: number; size: number; percentage: number }>();

function direction() {
  return props.orientation === 'right' &&
    props.container &&
    getComputedStyle(props.container).direction === 'rtl'
    ? -1
    : 1;
}
function setSize(next: number) {
  percentage.value = Math.max(25, Math.min(75, next));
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
  if (event.key === 'Home') setSize(25);
  else if (event.key === 'End') setSize(75);
  else setSize(percentage.value + (step === 0 ? -3 : 3) * direction());
}
</script>
