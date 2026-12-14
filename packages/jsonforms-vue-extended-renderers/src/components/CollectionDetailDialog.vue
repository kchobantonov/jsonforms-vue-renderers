<template>
  <dialog
    ref="element"
    class="jsonforms-detail-dialog"
    tabindex="-1"
    :aria-labelledby="titleId"
    :style="geometry.style.value"
    :data-maximized="maximized || undefined"
    @cancel.prevent="emit('dismiss')"
    @pointerdown="trackBackdrop"
    @click.self="dismissOutside"
  >
    <header class="jsonforms-detail-dialog-header">
      <h2
        :id="titleId"
        :data-draggable="draggable || undefined"
        :tabindex="draggable ? 0 : undefined"
        :aria-description="draggable ? moveHint : undefined"
        :aria-keyshortcuts="draggable ? arrowShortcuts : undefined"
        @pointerdown="draggable && geometry.start('move', $event)"
        @pointermove="geometry.move"
        @lostpointercapture="geometry.stop"
        @keydown="draggable && geometry.moveWithKeyboard($event)"
      >
        {{ title }}
      </h2>
      <component
        v-if="options.maximizable !== false"
        :is="actionButton"
        v-bind="headerButton"
        :aria-label="maximizeLabel"
        :title="maximizeLabel"
        @click="maximize"
      >
        <component :is="maximizeIcon.component" aria-hidden="true">{{
          maximizeIcon.glyph
        }}</component>
      </component>
      <component
        :is="actionButton"
        v-bind="headerButton"
        :aria-label="closeLabel"
        :title="closeLabel"
        @click="emit('dismiss')"
      >
        <component :is="closeIcon.component" aria-hidden="true">{{ closeIcon.glyph }}</component>
      </component>
    </header>
    <div class="jsonforms-detail-dialog-body"><slot /></div>
    <footer class="jsonforms-detail-dialog-footer"><slot name="actions" /></footer>
    <button
      v-if="resizable"
      class="jsonforms-detail-dialog-resize"
      type="button"
      :aria-label="resizeLabel"
      :aria-keyshortcuts="arrowShortcuts"
      :title="resizeLabel"
      @pointerdown="geometry.start('size', $event)"
      @pointermove="geometry.move"
      @lostpointercapture="geometry.stop"
      @keydown="geometry.resizeWithKeyboard"
    >
      ⌟
    </button>
  </dialog>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId } from 'vue';
import {
  useDetailDialogGeometry,
  type DetailDialogOptions,
} from '@chobantonov/jsonforms-vue-renderer-common';

import type { RowDetailButtons } from './rowDetailButtons';

const props = defineProps<{
  title: string;
  options: DetailDialogOptions;
  buttons?: RowDetailButtons;
}>();
const emit = defineEmits<{ dismiss: [] }>();
const element = ref<HTMLDialogElement>();
const titleId = useId();
const geometry = useDetailDialogGeometry(element, () => props.options);
const { maximized } = geometry;
const actionButton = computed(() => (props.buttons?.header ? props.buttons.component : 'button'));
const headerButton = computed(
  () => props.buttons?.header?.props ?? { type: 'button', class: 'jsonforms-detail-header-button' },
);
const maximizeIcon = computed(() => {
  const header = props.buttons?.header;
  if (header) return { component: maximized.value ? header.restore : header.maximize };
  return { component: 'span', glyph: maximized.value ? '❐' : '□' };
});
const closeIcon = computed(() => {
  const component = props.buttons?.header?.close;
  return component ? { component } : { component: 'span', glyph: '×' };
});
const draggable = computed(() => props.options.draggable === true && !maximized.value);
const resizable = computed(() => props.options.resizable === true && !maximized.value);
const t = useTranslator();
const closeLabel = computed(() => t.value('composite.close', 'Close'));
const resizeLabel = computed(() => t.value('composite.resize', 'Resize details dialog'));
const moveHint = computed(() =>
  t.value('composite.moveHint', 'Use the arrow keys to move this dialog.'),
);
const arrowShortcuts = 'ArrowLeft ArrowRight ArrowUp ArrowDown';
let backdropPressed = false;
const maximizeLabel = computed(() =>
  maximized.value
    ? t.value('composite.restore', 'Restore')
    : t.value('composite.maximize', 'Maximize'),
);

function maximize() {
  maximized.value = !maximized.value;
  void nextTick(geometry.clamp);
}

function outside(event: MouseEvent) {
  const rect = element.value?.getBoundingClientRect();
  return (
    !!rect &&
    (event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom)
  );
}

function trackBackdrop(event: PointerEvent) {
  backdropPressed =
    event.target === element.value && event.isPrimary && event.button === 0 && outside(event);
}

function dismissOutside(event: MouseEvent) {
  const startedOutside = backdropPressed;
  backdropPressed = false;
  if (startedOutside && event.detail !== 0 && outside(event)) emit('dismiss');
}

onMounted(() => {
  element.value?.showModal?.();
  element.value?.focus({ preventScroll: true });
  window.addEventListener('resize', geometry.clamp);
});
onBeforeUnmount(() => {
  element.value?.close?.();
  window.removeEventListener('resize', geometry.clamp);
});
</script>
