<template>
  <StepperItemPrimitive data-slot="stepper-item" :step="step"><slot /></StepperItemPrimitive>
</template>

<script setup lang="ts">
import { StepperItem as StepperItemPrimitive } from 'reka-ui';

defineProps<{ step: number }>();
</script>
