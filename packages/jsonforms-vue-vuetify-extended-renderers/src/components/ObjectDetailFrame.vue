<template>
  <VSheet tag="fieldset" border rounded class="pa-3 jsonforms-object-detail-frame">
    <legend v-if="$slots.title"><slot name="title" /></legend>
    <slot />
  </VSheet>
</template>

<script setup lang="ts">
import { VSheet } from 'vuetify/components';
</script>

<style scoped>
.jsonforms-object-detail-frame {
  min-inline-size: 0;
}

legend {
  font-weight: 600;
}
</style>
