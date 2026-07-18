<template>
  <CollapsibleRoot :open="open" @update:open="$emit('update:open', $event)"
    ><slot
  /></CollapsibleRoot>
</template>

<script setup lang="ts">
import { CollapsibleRoot } from 'reka-ui';

defineProps<{ open?: boolean }>();
defineEmits<{ 'update:open': [value: boolean] }>();
</script>
