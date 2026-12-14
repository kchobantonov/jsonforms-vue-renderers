<template>
  <div class="jsonforms-cell-error-summary">{{ errors }}</div>
</template>

<script setup lang="ts">
defineProps<{ errors?: string }>();
</script>

<style scoped>
.jsonforms-cell-error-summary {
  max-inline-size: min(22rem, 80vw);
  max-block-size: 50vh;
  overflow: auto;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
</style>
