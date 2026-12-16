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
        :autofocus="appliedOptions.focus"
        :placeholder="appliedOptions.placeholder"
        :value="value"
        :format="format"
        :show-time="columns"
        style="width: 100%"
        v-bind="antdvProps('DatePicker')"
        :disabled="isReadonlyInputDisabled(cell) || antdvProps('DatePicker').disabled === true"
        :input-read-only="cell.readonly || antdvProps('DatePicker').inputReadOnly"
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
import { isReadonlyInputDisabled } from '@chobantonov/jsonforms-vue-renderer-common';
import ClearableTextField from '../controls/ClearableTextField.vue';
import { useAntdvTemporalCell } from '../util/temporalBinding';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, type RendererProps } from '@jsonforms/vue';
import { DatePicker } from 'ant-design-vue';
import CellContent from './CellContent.vue';
import { inputId } from './common';
const props = defineProps(rendererProps<ControlElement>());
const {
  cell,
  appliedOptions,
  antdvProps,
  clearable,
  handleBlur,
  handleFocus,
  format,
  inputRender,
  inputError,
  canClearInput,
  value,
  columns,
  disabledDate,
  disabledTime,
  calendar,
  change,
  confirmCalendar,
} = useAntdvTemporalCell(props as RendererProps<ControlElement>, 'date-time');
</script>
