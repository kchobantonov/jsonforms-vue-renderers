<template>
  <CheckboxRoot
    data-slot="checkbox"
    class="jsonforms-shadcn-checkbox"
    :model-value="modelValue"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <CheckboxIndicator
      data-slot="checkbox-indicator"
      class="jsonforms-shadcn-checkbox-indicator"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20 6 9 17l-5-5" />
      </svg>
    </CheckboxIndicator>
  </CheckboxRoot>
</template>

<script setup lang="ts">
import { CheckboxIndicator, CheckboxRoot, type AcceptableValue } from 'reka-ui';

defineProps<{ modelValue?: AcceptableValue | boolean }>();
defineEmits<{ 'update:modelValue': [value: AcceptableValue | boolean] }>();
</script>
