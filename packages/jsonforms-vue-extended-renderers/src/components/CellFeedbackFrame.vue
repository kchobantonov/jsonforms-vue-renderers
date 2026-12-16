<template>
  <div class="jsonforms-cell-frame">
    <div data-cell-content><slot /></div>
    <div data-cell-feedback><slot name="feedback" /></div>
    <span v-if="errorId && errors" :id="errorId" hidden>{{ errors }}</span>
  </div>
</template>

<script setup lang="ts">
defineProps<{ errorId?: string; errors?: string }>();
</script>

<style scoped>
.jsonforms-cell-frame {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 2rem;
  align-items: center;
  column-gap: 0.25rem;
  min-inline-size: 0;
}

[data-cell-content] {
  min-inline-size: 0;
}

[data-cell-feedback] {
  display: grid;
  place-items: center;
}
</style>
