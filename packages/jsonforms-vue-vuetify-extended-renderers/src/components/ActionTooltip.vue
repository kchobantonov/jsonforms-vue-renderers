<template>
  <VTooltip :text="label" open-on-focus attach>
    <template #activator="{ props }"><slot :activator="props" /></template>
  </VTooltip>
</template>

<script setup lang="ts">
import { VTooltip } from 'vuetify/components';

defineProps<{ label: string }>();
</script>
