<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <Slider
      :value="control.data"
      :min="control.schema.minimum"
      :max="control.schema.maximum"
      :step="appliedOptions.step"
      :disabled="isReadonlyDisabled(control)"
      v-bind="antdvProps('Slider')"
      @update:value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { Slider } from 'ant-design-vue';
import { determineClearValue, useAntdvControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { isReadonlyDisabled, numberValue } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue(undefined);
const {
  control,
  appliedOptions,
  antdvProps,
  controlWrapper,
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useAntdvControl(
  useJsonFormsControl(props as RendererProps<ControlElement>),
  (value) => numberValue(value, clearValue),
);
</script>
