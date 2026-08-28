<template>
  <DialogDescriptionPrimitive
    data-slot="dialog-description"
    class="jsonforms-shadcn-dialog-description"
  >
    <slot />
  </DialogDescriptionPrimitive>
</template>

<script setup lang="ts">
import { DialogDescription as DialogDescriptionPrimitive } from 'reka-ui';
</script>
