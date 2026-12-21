<template>
  <TooltipProvider>
    <TooltipRoot :open="(hovered || focused) && !dismissed">
      <TooltipTrigger as-child>
        <span
          class="tooltip-anchor"
          @pointerenter="onPointerEnter"
          @pointerleave="hovered = false"
          @focusin="onFocus"
          @focusout="focused = false"
          @keydown.esc="dismissed = true"
          @click="dismissed = true"
          ><slot
        /></span>
      </TooltipTrigger>
      <TooltipContent :aria-label="label"
        ><span style="white-space: pre-line">{{ label }}</span></TooltipContent
      >
    </TooltipRoot>
  </TooltipProvider>
</template>

<script setup lang="ts">
import { TooltipContent, TooltipTrigger } from '@jsonforms-vue-shadcn-ui/tooltip';
import { TooltipProvider, TooltipRoot } from 'reka-ui';
import { ref } from 'vue';

defineProps<{ label: string }>();
const hovered = ref(false);
const focused = ref(false);
const dismissed = ref(false);

function onPointerEnter(event: PointerEvent) {
  if (event.pointerType === 'touch') return;
  hovered.value = true;
  dismissed.value = false;
}

function onFocus(event: FocusEvent) {
  focused.value = event.target instanceof HTMLElement && event.target.matches(':focus-visible');
  dismissed.value = false;
}
</script>

<style scoped>
.tooltip-anchor {
  display: inline-flex;
}
</style>
