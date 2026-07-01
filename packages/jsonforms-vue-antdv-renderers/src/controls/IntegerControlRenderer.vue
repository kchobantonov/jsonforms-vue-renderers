<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <InputNumber
      :id="inputId(control)"
      :class="styles.control.input"
      :disabled="isInputDisabled(control)"
      :readonly="control.readonly"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :status="control.errors ? 'error' : undefined"
      :value="control.data"
      :min="control.schema.minimum"
      :max="control.schema.maximum"
      :precision="0"
      :step="appliedOptions.step ?? 1"
      style="width: 100%"
      v-bind="antdvProps('InputNumber')"
      @update:value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { InputNumber } from 'ant-design-vue';
import { determineClearValue, useAntdvControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { inputId, isInputDisabled, numberValue } from './common';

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
  (value) => {
    const next = numberValue(value, clearValue);
    return typeof next === 'number' ? Math.trunc(next) : next;
  },
  300,
);
</script>
