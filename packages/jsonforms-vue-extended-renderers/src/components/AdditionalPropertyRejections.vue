<template>
  <ul role="list" data-rejected-properties>
    <li v-for="(message, index) in messages" :key="index">{{ message }}</li>
  </ul>
</template>

<script setup lang="ts">
defineProps<{ messages: string[] }>();
</script>
