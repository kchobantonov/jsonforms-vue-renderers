<template>
  <PopoverPortal :disabled="disablePortal">
    <PopoverContentPrimitive
      v-bind="$attrs"
      data-slot="popover-content"
      class="jsonforms-shadcn-popover-content"
    >
      <slot />
    </PopoverContentPrimitive>
  </PopoverPortal>
</template>

<script setup lang="ts">
import { PopoverContent as PopoverContentPrimitive, PopoverPortal } from 'reka-ui';

defineOptions({ inheritAttrs: false });
withDefaults(defineProps<{ disablePortal?: boolean }>(), { disablePortal: true });
</script>
