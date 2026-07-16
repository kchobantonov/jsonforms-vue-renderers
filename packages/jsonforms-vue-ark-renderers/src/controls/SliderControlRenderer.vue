<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <SliderRoot
      class="jsonforms-ark-slider"
      :model-value="[control.data ?? control.schema.minimum ?? 0]"
      :min="control.schema.minimum"
      :max="control.schema.maximum"
      :step="appliedOptions.step ?? 1"
      :disabled="isDisabled(control)"
      :invalid="!!control.errors"
      :required="control.required"
      v-bind="arkProps('SliderRoot')"
      @value-change="onValueChange"
    >
      <SliderValueText class="jsonforms-ark-slider-value" />
      <SliderControl class="jsonforms-ark-slider-control">
        <SliderTrack class="jsonforms-ark-slider-track">
          <SliderRange class="jsonforms-ark-slider-range" />
        </SliderTrack>
        <SliderThumb class="jsonforms-ark-slider-thumb" :index="0">
          <SliderHiddenInput @focus="handleFocus" @blur="handleBlur" />
        </SliderThumb>
      </SliderControl>
    </SliderRoot>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import {
  SliderControl,
  SliderHiddenInput,
  SliderRange,
  SliderRoot,
  SliderThumb,
  SliderTrack,
  SliderValueText,
} from '@ark-ui/vue/slider';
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
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useArkControl(useJsonFormsControl(props as RendererProps<ControlElement>), (value) =>
  numberValue(Array.isArray(value) ? value[0] : value, clearValue),
);

const onValueChange = (details: { value?: number[] }) => {
  onChange(details.value?.[0]);
};
</script>
