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
        <TimePicker
          :id="inputId(control)"
          :class="styles.control.input"
          :disabled="isReadonlyDisabled(control)"
          :autofocus="appliedOptions.focus"
          :placeholder="appliedOptions.placeholder"
          :status="inputError || control.errors ? 'error' : undefined"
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
    </InputAdornmentFrame>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { InputAdornmentFrame } from '@chobantonov/jsonforms-vue-extended-renderers';
import ClearableTextField from './ClearableTextField.vue';
import { useAntdvTemporalInput } from '../util/temporalInput';
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { TimePicker } from 'ant-design-vue';
import type { Dayjs } from 'dayjs';
import { computed } from 'vue';
import { useTimePickerSelection } from '../util/temporalPanel';
import { useAntdvClockPicker } from '../util/clockPicker';
import { determineClearValue, expandLocaleFormat, useAntdvControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { timeFormats, inputId, isReadonlyDisabled, pickerOutput, pickerValue } from './common';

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
const format = computed(() => expandLocaleFormat(appliedOptions.value.timeFormat ?? 'LT'));
const saveFormat = computed(() => appliedOptions.value.timeSaveFormat ?? 'HH:mm:ssZ');
const { bounds, columns, disabledTime } = useAntdvClockPicker(
  control,
  appliedOptions,
  format,
  'time',
  () => antdvProps('TimePicker'),
);
const value = computed(() =>
  pickerValue(control.value.data, format.value, saveFormat.value, timeFormats),
);
function commit(next: string | undefined) {
  if (!Object.is(next ?? clearValue, control.value.data)) onChange(next ?? clearValue);
}
const { inputRender, inputError, discardInput, canClearInput } = useAntdvTemporalInput(
  control,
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
