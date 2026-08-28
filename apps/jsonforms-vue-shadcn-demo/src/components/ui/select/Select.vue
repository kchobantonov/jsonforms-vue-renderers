<template>
  <SelectRoot :model-value="modelValue" @update:model-value="$emit('update:modelValue', $event)">
    <slot />
  </SelectRoot>
</template>

<script setup lang="ts">
import { SelectRoot, type AcceptableValue } from 'reka-ui';

defineProps<{ modelValue?: AcceptableValue | AcceptableValue[] }>();
defineEmits<{ 'update:modelValue': [value: AcceptableValue] }>();
</script>
