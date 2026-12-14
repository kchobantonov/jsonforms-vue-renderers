<template>
  <span class="jsonforms-file-cell-feedback" :class="severity">
    <slot
      :label="translate(`file.${severity}`, `${severity}: ${message}`, { message })"
      :message="message"
      :expanded="open"
      :toggle="() => (open = !open)"
      :dismiss="() => (open = false)"
    />
    <output v-if="open">{{ message }}</output>
  </span>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import { ref } from 'vue';

defineProps<{ message: string; severity: 'warning' | 'error' }>();
const translate = useTranslator();
const open = ref(false);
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
