<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <Slider
      class="jsonforms-shadcn-slider"
      :model-value="[control.data ?? control.schema.minimum ?? 0]"
      :min="control.schema.minimum"
      :max="control.schema.maximum"
      :step="appliedOptions.step ?? 1"
      :disabled="isDisabled(control)"
      v-bind="shadcnProps('SliderRoot')"
      @update:model-value="onChange"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { Slider } from '@jsonforms-vue-shadcn-ui/slider';
import { determineClearValue, useShadcnControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { isDisabled, numberValue } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue(undefined);
const { control, appliedOptions, shadcnProps, controlWrapper, onChange, styles } = useShadcnControl(
  useJsonFormsControl(props as RendererProps<ControlElement>),
  (value) => numberValue(Array.isArray(value) ? value[0] : value, clearValue),
);
</script>
