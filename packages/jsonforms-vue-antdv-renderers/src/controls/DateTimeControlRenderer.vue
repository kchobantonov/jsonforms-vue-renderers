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
            change(null);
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
          :panel-render="
            (panel) => calendar.renderPanel(panel, antdvProps('DatePicker').panelRender)
          "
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
    </InputAdornmentFrame>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { InputAdornmentFrame } from '@chobantonov/jsonforms-vue-extended-renderers';
import ClearableTextField from './ClearableTextField.vue';
import { useAntdvTemporalInput } from '../util/temporalInput';
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { DatePicker } from 'ant-design-vue';
import type { Dayjs } from 'dayjs';
import { computed } from 'vue';
import { useDateTimeCalendar } from '../util/dateTimeCalendar';
import { useAntdvClockPicker } from '../util/clockPicker';
import { determineClearValue, expandLocaleFormat, useAntdvControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { dateTimeFormats, inputId, isReadonlyDisabled, pickerOutput, pickerValue } from './common';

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
const format = computed(() => expandLocaleFormat(appliedOptions.value.dateTimeFormat ?? 'L LT'));
const saveFormat = computed(
  () => appliedOptions.value.dateTimeSaveFormat ?? 'YYYY-MM-DDTHH:mm:ssZ',
);
const { bounds, columns, disabledDate, disabledTime } = useAntdvClockPicker(
  control,
  appliedOptions,
  format,
  'date-time',
  () => antdvProps('DatePicker'),
);
const value = computed(() =>
  pickerValue(control.value.data, format.value, saveFormat.value, dateTimeFormats),
);
const calendar = useDateTimeCalendar(appliedOptions, format, value, bounds, change);
function commit(next: string | undefined) {
  if (!Object.is(next ?? clearValue, control.value.data)) onChange(next ?? clearValue);
}
const { inputRender, inputError, discardInput, canClearInput } = useAntdvTemporalInput(
  control,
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
