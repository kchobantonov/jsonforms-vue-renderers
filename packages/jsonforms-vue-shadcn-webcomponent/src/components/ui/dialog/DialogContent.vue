<template>
  <DialogPortal :disabled="disablePortal">
    <DialogOverlay
      data-slot="dialog-overlay"
      class="jsonforms-shadcn-dialog-overlay"
      @pointerdown.self="$emit('overlayPointerDown', $event)"
    />
    <DialogContentPrimitive
      v-bind="$attrs"
      data-slot="dialog-content"
      class="jsonforms-shadcn-dialog-content"
    >
      <slot />
    </DialogContentPrimitive>
  </DialogPortal>
</template>

<script setup lang="ts">
import { DialogContent as DialogContentPrimitive, DialogOverlay, DialogPortal } from 'reka-ui';

defineOptions({ inheritAttrs: false });
defineEmits<{ overlayPointerDown: [PointerEvent] }>();
withDefaults(defineProps<{ disablePortal?: boolean }>(), { disablePortal: true });
</script>
