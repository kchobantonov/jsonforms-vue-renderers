<template>
  <StepperRoot :model-value="modelValue" @update:model-value="handleModelValueUpdate">
    <slot />
  </StepperRoot>
</template>

<script setup lang="ts">
import { StepperRoot } from 'reka-ui';

defineProps<{ modelValue?: number }>();
const emit = defineEmits<{ 'update:modelValue': [value: number] }>();

const handleModelValueUpdate = (value: number | undefined) => {
  if (value !== undefined) {
    emit('update:modelValue', value);
  }
};
</script>
