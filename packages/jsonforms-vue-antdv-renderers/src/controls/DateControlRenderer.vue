<template>
  <ControlWrapper
    v-bind="controlWrapper"
    :errors="inputError || controlWrapper.errors"
    :styles="styles"
    :applied-options="appliedOptions"
  >
    <InputAdornmentFrame
      family="antdv"
      :options="appliedOptions"
      :invalid="!!inputError || !!control.errors"
    >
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
          :id="inputId(control)"
          :class="styles.control.input"
          :disabled="isReadonlyDisabled(control)"
          :autofocus="appliedOptions.focus"
          :placeholder="appliedOptions.placeholder"
          :status="inputError || control.errors ? 'error' : undefined"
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
    </InputAdornmentFrame>
  </ControlWrapper>
</template>

<script setup lang="ts">
import ClearableTextField from './ClearableTextField.vue';
import { useAntdvTemporalInput } from '../util/temporalInput';
import { type ControlElement } from '@jsonforms/core';
import { InputAdornmentFrame } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  datePickerView,
  formatCalendarPeriodDate,
  useDatePickerBounds,
} from '@chobantonov/jsonforms-vue-renderer-common';
import dayjs, { type Dayjs } from 'dayjs';
import { useDatePickerSelection } from '../util/datePickerSelection';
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
const picker = computed(() => {
  const view = datePickerView(appliedOptions.value.views, format.value);
  return view === 'day' ? 'date' : view;
});
const value = computed(() =>
  pickerValue(control.value.data, format.value, saveFormat.value, dateFormats),
);
const bounds = useDatePickerBounds(control, appliedOptions);
function isDateDisabled(date: Dayjs) {
  return (
    !formatCalendarPeriodDate(date, picker.value, bounds.value) ||
    antdvProps('DatePicker').disabledDate?.(date) === true
  );
}
function commit(next: string | undefined) {
  if (!Object.is(next ?? clearValue, control.value.data)) onChange(next ?? clearValue);
}
const { inputRender, inputError, discardInput, canClearInput } = useAntdvTemporalInput(
  control,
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
