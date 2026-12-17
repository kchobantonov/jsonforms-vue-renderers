<template>
  <span class="jsonforms-file-cell-feedback" :class="severity">
    <slot
      :label="translate(`file.${severity}`, `${severity}: ${message}`, { message })"
      :message="message"
      :expanded="open"
      :toggle="toggle"
      :dismiss="dismiss"
      :trigger-events="triggerEvents"
    />
    <output v-if="open && !nativeOverlay">{{ message }}</output>
  </span>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import { computed, ref } from 'vue';

defineProps<{ message: string; severity: 'warning' | 'error'; nativeOverlay?: boolean }>();
const translate = useTranslator();
const hovered = ref(false);
const focused = ref(false);
const activated = ref(false);
const dismissed = ref(false);
const open = computed(
  () => !dismissed.value && (hovered.value || focused.value || activated.value),
);

function dismiss() {
  activated.value = false;
  dismissed.value = true;
}

function toggle(event?: MouseEvent) {
  event?.stopPropagation();
  if (activated.value) dismiss();
  else {
    activated.value = true;
    dismissed.value = false;
  }
}

const triggerEvents = {
  onPointerenter(event: PointerEvent) {
    if (event.pointerType === 'touch') return;
    hovered.value = true;
    dismissed.value = false;
  },
  onPointerleave() {
    hovered.value = false;
  },
  onFocus() {
    focused.value = true;
    dismissed.value = false;
  },
  onBlur() {
    focused.value = false;
    activated.value = false;
  },
  onClick: toggle,
  onKeydown(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !open.value) return;
    event.stopPropagation();
    dismiss();
  },
};
</script>

<style scoped>
.jsonforms-file-cell-feedback {
  position: relative;
  display: inline-flex;
}
.jsonforms-file-cell-feedback.warning {
  color: var(--jsonforms-file-warning, #9a6200);
}
.jsonforms-file-cell-feedback.error {
  color: var(--jsonforms-file-error, #bd2323);
}
.jsonforms-file-cell-feedback output {
  position: absolute;
  z-index: 1;
  top: 100%;
  inset-inline-start: 0;
  inline-size: max-content;
  max-inline-size: min(16rem, 70vw);
  padding: 0.25rem 0.5rem;
  color: CanvasText;
  background: Canvas;
  border: 1px solid currentColor;
}
</style>
