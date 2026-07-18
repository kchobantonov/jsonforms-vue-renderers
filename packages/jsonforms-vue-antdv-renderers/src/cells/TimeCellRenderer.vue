<template>
  <CellContent :errors="cell.errors">
    <TimePicker
      :id="inputId(cell)"
      :disabled="isInputDisabled(cell)"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :value="value"
      :format="format"
      :allow-clear="clearable"
      style="width: 100%"
      v-bind="antdvProps('TimePicker')"
      @change="change"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </CellContent>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { TimePicker } from 'ant-design-vue';
import { computed } from 'vue';
import { determineClearValue, expandLocaleFormat } from '../util';
import CellContent from './CellContent.vue';
import { pickerOutput, pickerValue, timeFormats } from '../controls/common';
import { inputId, isInputDisabled, useAntdvCell } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const { cell, antdvProps, appliedOptions, clearable, handleBlur, handleFocus, onChange } =
  useAntdvCell(
    useJsonFormsCell(props as RendererProps<ControlElement>),
    (value) => value || clearValue,
  );
const format = computed(() =>
  expandLocaleFormat(appliedOptions.value.timeFormat ?? 'LT'),
);
const saveFormat = computed(() => appliedOptions.value.timeSaveFormat ?? 'HH:mm:ssZ');
const value = computed(() =>
  pickerValue(cell.value.data, format.value, saveFormat.value, timeFormats),
);
const change = (next: any) => {
  onChange(pickerOutput(next, saveFormat.value, clearValue));
};
</script>
