<template>
  <AvatarRoot class="jsonforms-shadcn-collection-item-avatar" data-array-item-avatar>
    <AvatarFallback>{{ index + 1 }}</AvatarFallback>
  </AvatarRoot>
</template>

<script setup lang="ts">
import { AvatarFallback, AvatarRoot } from 'reka-ui';

defineProps<{ index: number }>();
</script>

<style scoped>
.jsonforms-shadcn-collection-item-avatar {
  display: inline-grid;
  flex: none;
  place-items: center;
  min-inline-size: 1.75rem;
  block-size: 1.75rem;
  border-radius: 999px;
  background: var(--jsonforms-shadcn-muted-background);
}
</style>
