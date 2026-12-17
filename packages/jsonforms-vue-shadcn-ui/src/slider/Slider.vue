<template>
  <SliderRoot
    data-slot="slider"
    class="jsonforms-shadcn-slider"
    :model-value="modelValue"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <SliderTrack data-slot="slider-track" class="jsonforms-shadcn-slider-track">
      <SliderRange data-slot="slider-range" class="jsonforms-shadcn-slider-range" />
    </SliderTrack>
    <SliderThumb
      data-slot="slider-thumb"
      class="jsonforms-shadcn-slider-thumb"
      :aria-label="thumbLabel"
    />
  </SliderRoot>
</template>

<script setup lang="ts">
import { SliderRange, SliderRoot, SliderThumb, SliderTrack } from 'reka-ui';

defineProps<{ modelValue?: number[]; thumbLabel?: string }>();
defineEmits<{ 'update:modelValue': [value: number[] | undefined] }>();
</script>
