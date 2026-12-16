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
      <footer class="jsonforms-tuple-detail-actions jsonforms-detail-dialog-footer">
        <DetailDialogAction
          v-if="showClear"
          kind="clear"
          :disabled="clearDisabled"
          :hint="clearTitle"
          :label="clearLabel"
          @activate="$emit('clear')"
        />
        <DetailDialogAction
          kind="cancel"
          :hint="cancelTitle"
          :label="cancelLabel"
          @activate="$emit('dismiss')"
        />
        <DetailDialogAction
          kind="apply"
          :hint="applyTitle"
          :label="applyLabel"
          :disabled="applyDisabled"
          @activate="$emit('apply')"
        />
      </footer>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import type { TupleDialogProps } from '../util/tupleDialog';
import DetailDialogAction from './DetailDialogAction.vue';

const props = withDefaults(defineProps<TupleDialogProps>(), { cancelTitle: '', applyTitle: '' });
const emit = defineEmits<{ dismiss: []; afterClose: []; apply: []; clear: [] }>();
const dialog = ref<HTMLDialogElement>();

watch(
  [() => props.open, dialog],
  ([open, element]) => {
    if (!element || element.open === open) return;
    if (open) element.showModal();
    else element.close();
  },
  { flush: 'post' },
);

function closed() {
  if (props.open) emit('dismiss');
  void nextTick(() => emit('afterClose'));
}
</script>

<style scoped>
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
