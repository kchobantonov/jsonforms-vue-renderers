<template>
  <dialog
    ref="dialog"
    :aria-label="title"
    @cancel.prevent="$emit('dismiss')"
    @close="closed"
    @click.self="$emit('dismiss')"
  >
    <div>
      <h3>{{ title }}</h3>
      <slot />
      <div class="jsonforms-tuple-detail-actions">
        <button
          v-if="showClear"
          type="button"
          :disabled="clearDisabled"
          :title="clearTitle"
          @click="$emit('clear')"
        >
          {{ clearLabel }}
        </button>
        <button type="button" @click="$emit('dismiss')">{{ cancelLabel }}</button>
        <button type="button" :disabled="applyDisabled" @click="$emit('apply')">
          {{ applyLabel }}
        </button>
      </div>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import type { TupleDialogProps } from '../util/tupleDialog';

const props = defineProps<TupleDialogProps>();
const emit = defineEmits<{ dismiss: []; afterClose: []; apply: []; clear: [] }>();
const dialog = ref<HTMLDialogElement>();

watch(
  () => props.open,
  (open) => {
    if (open && dialog.value && !dialog.value.open) dialog.value.showModal();
    if (!open && dialog.value?.open) dialog.value.close();
  },
  { flush: 'post' },
);

function closed() {
  if (props.open) emit('dismiss');
  void nextTick(() => emit('afterClose'));
}
</script>

<style scoped>
.jsonforms-tuple-detail-actions {
  display: flex;
  justify-content: end;
  gap: 0.5rem;
  margin-block-start: 0.75rem;
}
dialog {
  color: inherit;
  background: var(--surface-card, var(--background, rgb(var(--v-theme-surface, 255, 255, 255))));
  max-inline-size: min(36rem, 90vw);
  max-block-size: 85vh;
  overflow: auto;
  border: 1px solid color-mix(in srgb, currentColor 20%, transparent);
  border-radius: 0.5rem;
  padding: 1rem;
}
dialog::backdrop {
  background: rgb(0 0 0 / 44%);
}
</style>
