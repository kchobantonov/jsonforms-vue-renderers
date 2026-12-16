<template>
  <span
    v-if="message"
    class="jsonforms-container-validation-indicator"
    data-object-validation
    role="img"
    :aria-label="message"
    :title="message"
    >!</span
  >
</template>

<script setup lang="ts">
defineProps<{ message?: string }>();
</script>

<style src="./containerValidation.css"></style>
