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
        :autofocus="appliedOptions.focus"
        :placeholder="appliedOptions.placeholder"
        :value="value"
        :format="format"
        style="width: 100%"
        :use12-hours="columns.use12Hours"
        v-bind="antdvProps('TimePicker')"
        :disabled="isReadonlyInputDisabled(cell) || antdvProps('TimePicker').disabled === true"
        :input-read-only="cell.readonly || antdvProps('TimePicker').inputReadOnly"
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
import { isReadonlyInputDisabled } from '@chobantonov/jsonforms-vue-renderer-common';
import ClearableTextField from '../controls/ClearableTextField.vue';
import { useAntdvTemporalCell } from '../util/temporalBinding';
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, type RendererProps } from '@jsonforms/vue';
import { TimePicker } from 'ant-design-vue';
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
  disabledTime,
  selection,
  change,
} = useAntdvTemporalCell(props as RendererProps<ControlElement>, 'time');
</script>
