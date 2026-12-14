<template>
  <RadioGroup
    :model-value="mode"
    aria-label="Theme mode"
    class="theme-mode-options"
    @update:model-value="setMode"
  >
    <label v-for="option in demoModeOptions" :key="option.value" :for="`${id}-${option.value}`">
      <RadioGroupItem :id="`${id}-${option.value}`" :value="option.value" />
      {{ option.label }}
    </label>
  </RadioGroup>
</template>

<script setup lang="ts">
import { useId } from 'vue';
import { demoModeOptions } from '@chobantonov/jsonforms-vue-demo-common';
import { RadioGroup, RadioGroupItem } from '@jsonforms-vue-shadcn-ui/radio-group';

const mode = defineModel<'system' | 'light' | 'dark'>({ required: true });
const id = useId();
function setMode(value: unknown) {
  if (value === 'system' || value === 'light' || value === 'dark') mode.value = value;
}
</script>
