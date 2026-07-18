<template>
  <DialogTitlePrimitive data-slot="dialog-title" class="jsonforms-shadcn-dialog-title">
    <slot />
  </DialogTitlePrimitive>
</template>

<script setup lang="ts">
import { DialogTitle as DialogTitlePrimitive } from 'reka-ui';
</script>
