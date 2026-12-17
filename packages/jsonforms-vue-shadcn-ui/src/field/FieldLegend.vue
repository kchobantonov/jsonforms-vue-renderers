<template>
  <legend data-slot="field-legend" :data-variant="variant" class="jsonforms-shadcn-field-legend">
    <slot />
  </legend>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ variant?: 'legend' | 'label' }>(), { variant: 'legend' });
</script>
