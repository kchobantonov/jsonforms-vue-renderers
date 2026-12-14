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
      <TimePicker
        :id="inputId(cell)"
        :disabled="isInputDisabled(cell)"
        :autofocus="appliedOptions.focus"
        :placeholder="appliedOptions.placeholder"
        :value="value"
        :format="format"
        style="width: 100%"
        v-bind="antdvProps('TimePicker')"
        :input-render="
          (input: Record<string, unknown>) =>
            inputRender(input, antdvProps('TimePicker').inputRender)
        "
        :panel-render="
          (panel) => selection.renderPanel(panel, antdvProps('TimePicker').panelRender)
        "
        :disabled-time="disabledTime"
        :show-hour="columns.showHour"
        :show-minute="columns.showMinute"
        :show-second="columns.showSecond"
        :open="selection.open.value"
        @open-change="selection.openChange"
        @select="selection.select"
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
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { TimePicker } from 'ant-design-vue';
import type { Dayjs } from 'dayjs';
import { computed } from 'vue';
import { useTimePickerSelection } from '../util/temporalPanel';
import { useAntdvClockPicker } from '../util/clockPicker';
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
const format = computed(() => expandLocaleFormat(appliedOptions.value.timeFormat ?? 'LT'));
const saveFormat = computed(() => appliedOptions.value.timeSaveFormat ?? 'HH:mm:ssZ');
const { bounds, columns, disabledTime } = useAntdvClockPicker(
  cell,
  appliedOptions,
  format,
  'time',
  () => antdvProps('TimePicker'),
);
const value = computed(() =>
  pickerValue(cell.value.data, format.value, saveFormat.value, timeFormats),
);
function commit(next: string | undefined) {
  if (!Object.is(next ?? clearValue, cell.value.data)) onChange(next ?? clearValue);
}
const { inputRender, inputError, discardInput, canClearInput } = useAntdvTemporalInput(
  cell,
  value,
  format,
  saveFormat,
  'time',
  commit,
);
const selection = useTimePickerSelection(appliedOptions, bounds, change);
function change(next: unknown) {
  if (next && typeof next !== 'string' && !selection.allows(next as Dayjs)) return;
  discardInput();
  commit(pickerOutput(next, saveFormat.value, clearValue));
}
</script>
