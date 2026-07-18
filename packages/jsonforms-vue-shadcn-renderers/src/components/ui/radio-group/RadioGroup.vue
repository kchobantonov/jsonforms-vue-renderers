<template>
  <RadioGroupRoot
    data-slot="radio-group"
    class="jsonforms-shadcn-radio-group"
    :model-value="modelValue"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <slot />
  </RadioGroupRoot>
</template>

<script setup lang="ts">
import { RadioGroupRoot, type AcceptableValue } from 'reka-ui';

defineProps<{ modelValue?: AcceptableValue }>();
defineEmits<{ 'update:modelValue': [value: AcceptableValue] }>();
</script>
