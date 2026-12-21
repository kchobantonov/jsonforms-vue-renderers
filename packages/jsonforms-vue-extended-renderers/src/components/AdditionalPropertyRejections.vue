<template>
  <component
    :is="tooltip"
    v-if="tooltip && messages.length"
    v-slot="slot"
    :label="messages.join('\n')"
  >
    <span
      v-bind="slot?.activator"
      class="jsonforms-container-validation-indicator"
      data-rejected-properties
      role="img"
      tabindex="0"
      :aria-label="messages.join('\n')"
      >!</span
    >
  </component>
  <ul v-else-if="!tooltip" role="list" data-rejected-properties>
    <li v-for="(message, index) in messages" :key="index">{{ message }}</li>
  </ul>
</template>

<script setup lang="ts">
import type { Component } from 'vue';
defineProps<{ messages: string[]; tooltip?: Component }>();
</script>

<style src="./containerValidation.css"></style>
