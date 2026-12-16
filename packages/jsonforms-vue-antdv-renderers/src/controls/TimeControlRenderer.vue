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
          :autofocus="appliedOptions.focus"
          :placeholder="appliedOptions.placeholder"
          :status="inputError || control.errors ? 'error' : undefined"
          :value="value"
          :format="format"
          style="width: 100%"
          :use12-hours="columns.use12Hours"
          v-bind="antdvProps('TimePicker')"
          :disabled="isReadonlyInputDisabled(control) || antdvProps('TimePicker').disabled === true"
          :input-read-only="control.readonly || antdvProps('TimePicker').inputReadOnly"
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
import { isReadonlyInputDisabled } from '@chobantonov/jsonforms-vue-renderer-common';
import { InputAdornmentFrame } from '@chobantonov/jsonforms-vue-extended-renderers';
import ClearableTextField from './ClearableTextField.vue';
import { useAntdvTemporalControl } from '../util/temporalBinding';
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, type RendererProps } from '@jsonforms/vue';
import { TimePicker } from 'ant-design-vue';
import ControlWrapper from './ControlWrapper.vue';
import { inputId } from './common';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  appliedOptions,
  antdvProps,
  clearable,
  handleBlur,
  handleFocus,
  controlWrapper,
  styles,
  format,
  inputRender,
  inputError,
  canClearInput,
  value,
  columns,
  disabledTime,
  selection,
  change,
} = useAntdvTemporalControl(props as RendererProps<ControlElement>, 'time');
</script>
