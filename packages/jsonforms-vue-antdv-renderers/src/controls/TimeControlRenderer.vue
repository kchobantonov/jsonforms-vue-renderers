<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <TimePicker
      :id="inputId(control)"
      :class="styles.control.input"
      :disabled="isReadonlyDisabled(control)"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :status="control.errors ? 'error' : undefined"
      :value="value"
      :format="format"
      
      :allow-clear="clearable"
      style="width: 100%"
      v-bind="antdvProps('TimePicker')"
      @change="change"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { TimePicker } from 'ant-design-vue';
import { computed } from 'vue';
import { determineClearValue, expandLocaleFormat, useAntdvControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import {
  timeFormats,
  inputId,
  isReadonlyDisabled,
  pickerOutput,
  pickerValue,
} from './common';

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
  useJsonFormsControl(props as RendererProps<ControlElement>),
  (value) => value || clearValue,
);
const format = computed(() =>
  expandLocaleFormat(appliedOptions.value.timeFormat ?? 'LT'),
);
const saveFormat = computed(() => appliedOptions.value.timeSaveFormat ?? 'HH:mm:ssZ');
const value = computed(() =>
  pickerValue(control.value.data, format.value, saveFormat.value, timeFormats),
);
const change = (next: any) => {
  onChange(pickerOutput(next, saveFormat.value, clearValue));
};
</script>
