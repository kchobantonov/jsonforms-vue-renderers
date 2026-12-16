<template>
  <span class="file-display-name" :title="name">{{ name }}</span>
</template>

<script setup lang="ts">
defineProps<{ name: string }>();
</script>

<style scoped>
.file-display-name {
  display: inline-block;
  max-inline-size: min(18rem, 100%);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
