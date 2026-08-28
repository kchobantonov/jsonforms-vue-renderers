<template>
  <SelectItemPrimitive data-slot="select-item" class="jsonforms-shadcn-select-item">
    <SelectItemText><slot /></SelectItemText>
  </SelectItemPrimitive>
</template>

<script setup lang="ts">
import { SelectItem as SelectItemPrimitive, SelectItemText } from 'reka-ui';
</script>
