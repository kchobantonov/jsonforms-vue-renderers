<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <Select
      :id="inputId(control)"
      :class="styles.control.input"
      :disabled="isReadonlyDisabled(control)"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :status="control.errors ? 'error' : undefined"
      :value="control.data ?? []"
      :options="selectOptions(control)"
      :allow-clear="clearable"
      mode="multiple"
      style="width: 100%"
      v-bind="antdvProps('Select')"
      @update:value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsMultiEnumControl, type RendererProps } from '@jsonforms/vue';
import { Select } from 'ant-design-vue';
import { determineClearValue, useAntdvControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { inputId, isReadonlyDisabled, selectOptions } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const {
  control,
  appliedOptions,
  antdvProps,
  clearable,
  controlWrapper,
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useAntdvControl(
  useJsonFormsMultiEnumControl(props as RendererProps<ControlElement>),
  (value) => (value === null ? clearValue : value),
);
</script>
