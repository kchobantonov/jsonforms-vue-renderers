<template>
  <TabsRoot
    data-slot="tabs"
    :model-value="modelValue"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <slot />
  </TabsRoot>
</template>

<script setup lang="ts">
import { TabsRoot } from 'reka-ui';

defineProps<{ modelValue?: string | number }>();
defineEmits<{ 'update:modelValue': [value: string | number] }>();
</script>
