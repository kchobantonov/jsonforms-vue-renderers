<template>
  <PopoverRoot :open="open" @update:open="$emit('update:open', $event)"><slot /></PopoverRoot>
</template>

<script setup lang="ts">
import { PopoverRoot } from 'reka-ui';

defineProps<{ open?: boolean }>();
defineEmits<{ 'update:open': [value: boolean] }>();
</script>
