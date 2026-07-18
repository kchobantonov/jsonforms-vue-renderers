<template>
  <SwitchRoot
    data-slot="switch"
    class="jsonforms-shadcn-switch"
    :model-value="modelValue"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <SwitchThumb data-slot="switch-thumb" class="jsonforms-shadcn-switch-thumb" />
  </SwitchRoot>
</template>

<script setup lang="ts">
import { SwitchRoot, SwitchThumb } from 'reka-ui';

defineProps<{ modelValue?: boolean }>();
defineEmits<{ 'update:modelValue': [value: boolean] }>();
</script>
