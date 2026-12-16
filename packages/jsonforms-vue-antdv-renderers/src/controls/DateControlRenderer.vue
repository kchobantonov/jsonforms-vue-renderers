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
          :autofocus="appliedOptions.focus"
          :placeholder="appliedOptions.placeholder"
          :status="inputError || control.errors ? 'error' : undefined"
          :value="selection.preview.value"
          :format="format"
          :picker="picker"
          style="width: 100%"
          v-bind="antdvProps('DatePicker')"
          :disabled="isReadonlyInputDisabled(control) || antdvProps('DatePicker').disabled === true"
          :input-read-only="control.readonly || antdvProps('DatePicker').inputReadOnly"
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
import { useAntdvTemporalControl } from '../util/temporalBinding';
import { type ControlElement } from '@jsonforms/core';
import { InputAdornmentFrame } from '@chobantonov/jsonforms-vue-extended-renderers';
import { isReadonlyInputDisabled } from '@chobantonov/jsonforms-vue-renderer-common';
import { rendererProps, type RendererProps } from '@jsonforms/vue';
import { DatePicker } from 'ant-design-vue';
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
  picker,
  selection,
  isDateDisabled,
} = useAntdvTemporalControl(props as RendererProps<ControlElement>, 'date');
</script>
