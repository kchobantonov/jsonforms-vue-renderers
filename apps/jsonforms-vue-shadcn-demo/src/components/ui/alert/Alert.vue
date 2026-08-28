<template>
  <div
    role="alert"
    data-slot="alert"
    class="jsonforms-shadcn-alert"
    :class="{ 'jsonforms-shadcn-alert-destructive': variant === 'destructive' }"
  >
    <slot />
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: 'default' | 'destructive';
  }>(),
  {
    variant: 'default',
  },
);
</script>
