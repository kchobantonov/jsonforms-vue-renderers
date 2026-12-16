<template>
  <FieldSet class="jsonforms-shadcn-group">
    <FieldLegend v-if="$slots.title"><slot name="title" /></FieldLegend>
    <slot />
  </FieldSet>
</template>

<script setup lang="ts">
import { FieldLegend, FieldSet } from '@jsonforms-vue-shadcn-ui/field';
</script>
