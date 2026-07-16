<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    focusable="false"
    aria-hidden="true"
  >
    <path v-if="name === 'chevron-right'" d="m9 18 6-6-6-6" />
    <template v-else-if="name === 'eye'">
      <path d="M2.1 12s3.6-7 9.9-7 9.9 7 9.9 7-3.6 7-9.9 7-9.9-7-9.9-7Z" />
      <circle cx="12" cy="12" r="3" />
    </template>
    <template v-else-if="name === 'eye-off'">
      <path d="m3 3 18 18" />
      <path d="M10.6 5.2A10.7 10.7 0 0 1 12 5c6.3 0 9.9 7 9.9 7a15.7 15.7 0 0 1-2.2 3.1" />
      <path d="M6.6 6.6C3.7 8.6 2.1 12 2.1 12s3.6 7 9.9 7a9.7 9.7 0 0 0 4.1-.9" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </template>
    <template v-else-if="name === 'pencil'">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
    </template>
    <path v-else-if="name === 'x'" d="M18 6 6 18M6 6l12 12" />
    <template v-else>
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="m19 6-1 14H6L5 6" />
      <path d="M10 11v5M14 11v5" />
    </template>
  </svg>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    name: 'chevron-right' | 'eye' | 'eye-off' | 'pencil' | 'trash' | 'x';
    size?: string | number;
  }>(),
  {
    size: 16,
  },
);
</script>

<style scoped>
svg {
  display: block;
  flex: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 2;
}
</style>
