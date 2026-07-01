<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <SliderRoot
      class="jsonforms-ark-slider"
      :value="[control.data ?? control.schema.minimum ?? 0]"
      :min="control.schema.minimum"
      :max="control.schema.maximum"
      :step="appliedOptions.step ?? 1"
      :disabled="isDisabled(control)"
      v-bind="arkProps('SliderRoot')"
      @value-change="onValueChange"
    >
      <SliderTrack class="jsonforms-ark-slider-track">
        <SliderRange class="jsonforms-ark-slider-range" />
      </SliderTrack>
      <SliderThumb class="jsonforms-ark-slider-thumb" :index="0" />
    </SliderRoot>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { SliderRange, SliderRoot, SliderThumb, SliderTrack } from '@ark-ui/vue/slider';
import { determineClearValue, useArkControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { isDisabled, numberValue } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue(undefined);
const {
  control,
  appliedOptions,
  arkProps,
  controlWrapper,
  onChange,
  styles,
} = useArkControl(
  useJsonFormsControl(props as RendererProps<ControlElement>),
  (value) => numberValue(Array.isArray(value) ? value[0] : value, clearValue),
);

const onValueChange = (details: { value?: number[] }) => {
  onChange(details.value?.[0]);
};
</script>
