<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <DatePicker
      :id="inputId(control)"
      :class="styles.control.input"
      :disabled="isReadonlyDisabled(control)"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :status="control.errors ? 'error' : undefined"
      :value="value"
      :format="format"
      :picker="picker"
      :allow-clear="clearable"
      style="width: 100%"
      v-bind="antdvProps('DatePicker')"
      @change="change"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { DatePicker } from 'ant-design-vue';
import { computed } from 'vue';
import { determineClearValue, expandLocaleFormat, useAntdvControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { dateFormats, inputId, isReadonlyDisabled, pickerOutput, pickerValue } from './common';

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
const format = computed(() => expandLocaleFormat(appliedOptions.value.dateFormat ?? 'L'));
const saveFormat = computed(() => appliedOptions.value.dateSaveFormat ?? 'YYYY-MM-DD');
const picker = computed(() =>
  !saveFormat.value.includes('M') ? 'year' : !saveFormat.value.includes('D') ? 'month' : 'date',
);
const value = computed(() =>
  pickerValue(control.value.data, format.value, saveFormat.value, dateFormats),
);
const change = (next: any) => {
  onChange(pickerOutput(next, saveFormat.value, clearValue));
};
</script>
