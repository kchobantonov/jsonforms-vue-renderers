<template>
  <SelectItemPrimitive v-bind="props" data-slot="select-item" class="jsonforms-shadcn-select-item">
    <SelectItemText><slot /></SelectItemText>
  </SelectItemPrimitive>
</template>

<script setup lang="ts">
import { SelectItem as SelectItemPrimitive, SelectItemText, type SelectItemProps } from 'reka-ui';

const props = defineProps<SelectItemProps>();
</script>
