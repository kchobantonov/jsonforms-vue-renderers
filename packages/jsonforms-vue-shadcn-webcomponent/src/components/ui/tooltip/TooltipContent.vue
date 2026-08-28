<template>
  <TooltipPortal disabled>
    <TooltipContentPrimitive
      v-bind="$attrs"
      data-slot="tooltip-content"
      class="jsonforms-shadcn-tooltip-content"
      :side-offset="sideOffset"
    >
      <slot />
    </TooltipContentPrimitive>
  </TooltipPortal>
</template>

<script setup lang="ts">
import { TooltipContent as TooltipContentPrimitive, TooltipPortal } from 'reka-ui';

defineOptions({ inheritAttrs: false });
withDefaults(defineProps<{ sideOffset?: number }>(), { sideOffset: 4 });
</script>
