<template>
  <CellContent :errors="inputError || cell.errors">
    <ClearableTextField
      :show="clearable && canClearInput"
      trailing-icon
      @clear="
        (input) => {
          input?.focus();
          selection.change(null);
        }
      "
    >
      <DatePicker
        :id="inputId(cell)"
        :disabled="isInputDisabled(cell)"
        :autofocus="appliedOptions.focus"
        :placeholder="appliedOptions.placeholder"
        :value="selection.preview.value"
        :format="format"
        :picker="picker"
        style="width: 100%"
        v-bind="antdvProps('DatePicker')"
        :input-render="
          (input: Record<string, unknown>) =>
            inputRender(input, antdvProps('DatePicker').inputRender)
        "
        :open="selection.open.value"
        :panel-render="
          (panel) => selection.renderPanel(panel, antdvProps('DatePicker').panelRender)
        "
        :disabled-date="isDateDisabled"
        @open-change="selection.openChange"
        @change="selection.change"
        @focus="handleFocus"
        @blur="handleBlur"
        :allow-clear="false"
      />
    </ClearableTextField>
  </CellContent>
</template>

<script setup lang="ts">
import ClearableTextField from '../controls/ClearableTextField.vue';
import { useAntdvTemporalInput } from '../util/temporalInput';
import { type ControlElement } from '@jsonforms/core';
import {
  datePickerView,
  formatCalendarPeriodDate,
  useDatePickerBounds,
} from '@chobantonov/jsonforms-vue-renderer-common';
import dayjs, { type Dayjs } from 'dayjs';
import { useDatePickerSelection } from '../util/datePickerSelection';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { DatePicker } from 'ant-design-vue';
import { computed } from 'vue';
import { determineClearValue, expandLocaleFormat } from '../util';
import CellContent from './CellContent.vue';
import { dateFormats, pickerOutput, pickerValue } from '../controls/common';
import { inputId, isInputDisabled, useAntdvCell } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const { cell, antdvProps, appliedOptions, clearable, handleBlur, handleFocus, onChange } =
  useAntdvCell(
    useJsonFormsCell(props as RendererProps<ControlElement>),
    (value) => value || clearValue,
  );
const format = computed(() => expandLocaleFormat(appliedOptions.value.dateFormat ?? 'L'));
const saveFormat = computed(() => appliedOptions.value.dateSaveFormat ?? 'YYYY-MM-DD');
const picker = computed(() => {
  const view = datePickerView(appliedOptions.value.views, format.value);
  return view === 'day' ? 'date' : view;
});
const value = computed(() =>
  pickerValue(cell.value.data, format.value, saveFormat.value, dateFormats),
);
const bounds = useDatePickerBounds(cell, appliedOptions);
function isDateDisabled(date: Dayjs) {
  return (
    !formatCalendarPeriodDate(date, picker.value, bounds.value) ||
    antdvProps('DatePicker').disabledDate?.(date) === true
  );
}
function commit(next: string | undefined) {
  if (!Object.is(next ?? clearValue, cell.value.data)) onChange(next ?? clearValue);
}
const { inputRender, inputError, discardInput, canClearInput } = useAntdvTemporalInput(
  cell,
  value,
  format,
  saveFormat,
  'date',
  commit,
);
const selection = useDatePickerSelection(
  appliedOptions,
  value,
  change,
  (next) => !isDateDisabled(typeof next === 'string' ? dayjs(next) : next),
);
function change(next: Dayjs | string | null) {
  if (next && typeof next !== 'string' && picker.value !== 'date') {
    const allowed = formatCalendarPeriodDate(next, picker.value, bounds.value);
    if (!allowed) return;
    next = allowed;
  }
  discardInput();
  commit(pickerOutput(next, saveFormat.value, clearValue));
}
</script>
