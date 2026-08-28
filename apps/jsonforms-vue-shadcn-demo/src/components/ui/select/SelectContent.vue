<template>
  <SelectPortal disabled>
    <SelectContentPrimitive
      v-bind="$attrs"
      data-slot="select-content"
      class="jsonforms-shadcn-select-content"
    >
      <SelectViewport><slot /></SelectViewport>
    </SelectContentPrimitive>
  </SelectPortal>
</template>

<script setup lang="ts">
import { SelectContent as SelectContentPrimitive, SelectPortal, SelectViewport } from 'reka-ui';

defineOptions({ inheritAttrs: false });
</script>
