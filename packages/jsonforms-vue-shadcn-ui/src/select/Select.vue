<template>
  <SelectRoot
    :model-value="modelValue"
    :multiple="multiple"
    :disabled="disabled"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <slot />
  </SelectRoot>
</template>

<script setup lang="ts">
import { SelectRoot, type AcceptableValue } from 'reka-ui';

defineProps<{
  modelValue?: AcceptableValue | AcceptableValue[];
  multiple?: boolean;
  disabled?: boolean;
}>();
defineEmits<{ 'update:modelValue': [value: AcceptableValue | AcceptableValue[]] }>();
</script>
