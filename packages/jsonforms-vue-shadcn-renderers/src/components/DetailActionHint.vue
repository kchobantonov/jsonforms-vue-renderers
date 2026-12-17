<template>
  <TooltipProvider>
    <TooltipRoot :open="open">
      <TooltipTrigger as-child>
        <span ref="anchor"><slot /></span>
      </TooltipTrigger>
      <TooltipContent
        :align="align"
        :collision-boundary="boundary"
        :collision-padding="8"
        :style="{ pointerEvents: 'none' }"
        >{{ text }}</TooltipContent
      >
    </TooltipRoot>
  </TooltipProvider>
</template>

<script setup lang="ts">
import { TooltipContent, TooltipTrigger } from '@jsonforms-vue-shadcn-ui/tooltip';
import { TooltipProvider, TooltipRoot } from 'reka-ui';
import { computed, useTemplateRef } from 'vue';

defineProps<{ text: string; open: boolean; align: 'start' | 'end' }>();
const anchor = useTemplateRef<HTMLElement>('anchor');
const boundary = computed(() => anchor.value?.closest('dialog') ?? undefined);
</script>
