<template>
  <TooltipProvider :delay-duration="delayDuration">
    <TooltipRoot><slot /></TooltipRoot>
  </TooltipProvider>
</template>

<script setup lang="ts">
import { TooltipProvider, TooltipRoot } from 'reka-ui';

withDefaults(defineProps<{ delayDuration?: number }>(), { delayDuration: 150 });
</script>
