<template>
  <VTooltip ref="tooltip" :text="label" location="top end" open-on-focus :attach="dialog">
    <template #activator="{ props }"><slot :activator="props" /></template>
  </VTooltip>
</template>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { VTooltip } from 'vuetify/components';

defineProps<{ label: string }>();
const tooltip = useTemplateRef<InstanceType<typeof VTooltip>>('tooltip');
// Keep the overlay in the top layer when the activator is inside a native dialog.
const dialog = computed(() => tooltip.value?.activatorEl?.closest('dialog') ?? false);
</script>
