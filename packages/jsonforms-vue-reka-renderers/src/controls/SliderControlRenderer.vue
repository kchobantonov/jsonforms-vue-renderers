<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <SliderRoot
      class="jsonforms-reka-slider"
      :model-value="[control.data ?? control.schema.minimum ?? 0]"
      :min="control.schema.minimum"
      :max="control.schema.maximum"
      :step="appliedOptions.step ?? 1"
      :disabled="isDisabled(control)"
      v-bind="rekaProps('SliderRoot')"
      @update:model-value="onChange"
    >
      <SliderTrack class="jsonforms-reka-slider-track">
        <SliderRange class="jsonforms-reka-slider-range" />
      </SliderTrack>
      <SliderThumb class="jsonforms-reka-slider-thumb" />
    </SliderRoot>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { SliderRange, SliderRoot, SliderThumb, SliderTrack } from 'reka-ui';
import { determineClearValue, useRekaControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { isDisabled, numberValue } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue(undefined);
const {
  control,
  appliedOptions,
  rekaProps,
  controlWrapper,
  onChange,
  styles,
} = useRekaControl(
  useJsonFormsControl(props as RendererProps<ControlElement>),
  (value) => numberValue(Array.isArray(value) ? value[0] : value, clearValue),
);
</script>
