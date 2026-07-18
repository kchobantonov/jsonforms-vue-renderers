<template>
  <div
    role="group"
    data-slot="field"
    :data-orientation="orientation"
    class="jsonforms-shadcn-field"
    :class="`jsonforms-shadcn-field-${orientation}`"
  >
    <slot />
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    orientation?: 'vertical' | 'horizontal' | 'responsive';
  }>(),
  { orientation: 'vertical' },
);
</script>
