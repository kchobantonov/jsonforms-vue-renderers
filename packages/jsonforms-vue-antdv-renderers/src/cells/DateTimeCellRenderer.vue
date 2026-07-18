<template>
  <CellContent :errors="cell.errors">
    <DatePicker
      :id="inputId(cell)"
      :disabled="isInputDisabled(cell)"
      :value="value"
      :format="format"
      :show-time="true"
      :allow-clear="clearable"
      style="width: 100%"
      v-bind="antdvProps('DatePicker')"
      @change="change"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </CellContent>
</template>
<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { DatePicker } from 'ant-design-vue';
import { computed } from 'vue';
import { determineClearValue, expandLocaleFormat } from '../util';
import { dateTimeFormats, pickerOutput, pickerValue } from '../controls/common';
import CellContent from './CellContent.vue';
import { inputId, isInputDisabled, useAntdvCell } from './common';
const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const { cell, antdvProps, appliedOptions, clearable, handleBlur, handleFocus, onChange } =
  useAntdvCell(
    useJsonFormsCell(props as RendererProps<ControlElement>),
    (value) => value || clearValue,
  );
const format = computed(() =>
  expandLocaleFormat(appliedOptions.value.dateTimeFormat ?? 'L LT'),
);
const saveFormat = computed(
  () => appliedOptions.value.dateTimeSaveFormat ?? 'YYYY-MM-DDTHH:mm:ssZ',
);
const value = computed(() =>
  pickerValue(cell.value.data, format.value, saveFormat.value, dateTimeFormats),
);
const change = (next: any) => onChange(pickerOutput(next, saveFormat.value, clearValue));
</script>
