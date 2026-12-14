<template>
  <CellContent :errors="inputError || cell.errors">
    <ClearableTextField
      :show="clearable && canClearInput"
      trailing-icon
      @clear="
        (input) => {
          input?.focus();
          change(null);
        }
      "
    >
      <DatePicker
        :id="inputId(cell)"
        :disabled="isInputDisabled(cell)"
        :autofocus="appliedOptions.focus"
        :placeholder="appliedOptions.placeholder"
        :value="value"
        :format="format"
        :show-time="columns"
        style="width: 100%"
        v-bind="antdvProps('DatePicker')"
        :input-render="
          (input: Record<string, unknown>) =>
            inputRender(
              { ...input, onKeydownCapture: calendar.keydown },
              antdvProps('DatePicker').inputRender,
            )
        "
        :panel-render="(panel) => calendar.renderPanel(panel, antdvProps('DatePicker').panelRender)"
        :disabled-time="(date) => disabledTime(calendar.dateForClock(date))"
        :disabled-date="(date) => disabledDate(calendar.dateForClock(date) ?? date)"
        :open="calendar.open.value"
        @open-change="calendar.openChange"
        @select="calendar.select"
        @ok="confirmCalendar"
        @change="change"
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
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { DatePicker } from 'ant-design-vue';
import type { Dayjs } from 'dayjs';
import { computed } from 'vue';
import { useDateTimeCalendar } from '../util/dateTimeCalendar';
import { useAntdvClockPicker } from '../util/clockPicker';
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
const format = computed(() => expandLocaleFormat(appliedOptions.value.dateTimeFormat ?? 'L LT'));
const saveFormat = computed(
  () => appliedOptions.value.dateTimeSaveFormat ?? 'YYYY-MM-DDTHH:mm:ssZ',
);
const { bounds, columns, disabledDate, disabledTime } = useAntdvClockPicker(
  cell,
  appliedOptions,
  format,
  'date-time',
  () => antdvProps('DatePicker'),
);
const value = computed(() =>
  pickerValue(cell.value.data, format.value, saveFormat.value, dateTimeFormats),
);
const calendar = useDateTimeCalendar(appliedOptions, format, value, bounds, change);
function commit(next: string | undefined) {
  if (!Object.is(next ?? clearValue, cell.value.data)) onChange(next ?? clearValue);
}
const { inputRender, inputError, discardInput, canClearInput } = useAntdvTemporalInput(
  cell,
  value,
  format,
  saveFormat,
  'date-time',
  commit,
);
function change(next: unknown) {
  const selected = calendar.resolveSelection(next);
  if (
    selected &&
    typeof selected !== 'string' &&
    !calendar.selectedDateTimeAllowed(selected as Dayjs)
  )
    return;
  calendar.reset();
  discardInput();
  commit(pickerOutput(selected, saveFormat.value, clearValue));
}

function confirmCalendar(next: unknown) {
  if (calendar.date.value) change(next);
}
</script>
