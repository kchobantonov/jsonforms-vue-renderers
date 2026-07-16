<template>
  <CheckboxRoot
    data-slot="checkbox"
    class="jsonforms-shadcn-checkbox"
    :model-value="modelValue"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <CheckboxIndicator data-slot="checkbox-indicator">✓</CheckboxIndicator>
  </CheckboxRoot>
</template>

<script setup lang="ts">
import { CheckboxIndicator, CheckboxRoot, type AcceptableValue } from 'reka-ui';

defineProps<{ modelValue?: AcceptableValue | boolean }>();
defineEmits<{ 'update:modelValue': [value: AcceptableValue | boolean] }>();
</script>
