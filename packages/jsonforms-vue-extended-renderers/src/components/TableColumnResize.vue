<template>
  <span
    ref="handle"
    class="jsonforms-table-column-resize"
    role="separator"
    tabindex="0"
    aria-orientation="vertical"
    :aria-label="label"
    :aria-valuemin="bounds.min"
    :aria-valuemax="bounds.max"
    :aria-valuenow="Math.min(bounds.max, Math.max(bounds.min, current))"
    :data-table-resizing="drag ? '' : undefined"
    @keydown="onKeydown"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @lostpointercapture="drag = undefined"
    @click.stop
  />
</template>

<script setup lang="ts">
import { getTranslator } from '@jsonforms/core';
import { useJsonForms } from '@jsonforms/vue';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { columnWidthBounds, type TableColumn } from '@chobantonov/jsonforms-vue-renderer-common';

const props = defineProps<{ column: TableColumn; title: string }>();
const emit = defineEmits<{ resize: [width: number, table: HTMLTableElement] }>();
const form = useJsonForms();
const handle = ref<HTMLElement>();
const current = ref(props.column.width ?? 180);
const bounds = computed(() => columnWidthBounds(props.column, current.value));
const label = computed(() => {
  const translated = getTranslator()({ jsonforms: form })(
    'collection.resizeColumn',
    'Resize {field} column',
    { field: props.title },
  );
  return (translated ?? 'Resize {field} column').replace('{field}', () => props.title);
});
const drag = ref<{ pointer: number; start: number; width: number }>();
let observer: ResizeObserver | undefined;

function measure() {
  const cell = handle.value?.closest('th');
  const width = cell?.getBoundingClientRect().width;
  if (width) current.value = Math.round(width);
}

onMounted(() => {
  const cell = handle.value?.closest('th');
  if (!cell || typeof ResizeObserver === 'undefined') return;
  observer = new ResizeObserver(measure);
  observer.observe(cell);
  measure();
});
onBeforeUnmount(() => observer?.disconnect());

function direction() {
  return handle.value && getComputedStyle(handle.value).direction === 'rtl' ? -1 : 1;
}

function resize(width: number) {
  const table = handle.value?.closest('table');
  if (!table) return;
  const next = Math.min(bounds.value.max, Math.max(bounds.value.min, width));
  current.value = next;
  emit('resize', next, table);
}

function onKeydown(event: KeyboardEvent) {
  const increment = event.shiftKey ? 32 : 8;
  const steps: Record<string, number> = {
    ArrowLeft: current.value - increment * direction(),
    ArrowRight: current.value + increment * direction(),
    Home: bounds.value.min,
    End: bounds.value.max,
  };
  if (!Object.prototype.hasOwnProperty.call(steps, event.key)) return;
  event.preventDefault();
  resize(steps[event.key]);
}

function onPointerDown(event: PointerEvent) {
  if (event.button !== 0 || !event.isPrimary) return;
  event.preventDefault();
  handle.value?.setPointerCapture(event.pointerId);
  drag.value = { pointer: event.pointerId, start: event.clientX, width: current.value };
}

function onPointerMove(event: PointerEvent) {
  if (drag.value?.pointer !== event.pointerId) return;
  resize(drag.value.width + (event.clientX - drag.value.start) * direction());
}
</script>

<style src="./tableColumn.css"></style>
