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
        :autofocus="appliedOptions.focus"
        :placeholder="appliedOptions.placeholder"
        :value="selection.preview.value"
        :format="format"
        :picker="picker"
        style="width: 100%"
        v-bind="antdvProps('DatePicker')"
        :disabled="isReadonlyInputDisabled(cell) || antdvProps('DatePicker').disabled === true"
        :input-read-only="cell.readonly || antdvProps('DatePicker').inputReadOnly"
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
import { useAntdvTemporalCell } from '../util/temporalBinding';
import { type ControlElement } from '@jsonforms/core';
import { isReadonlyInputDisabled } from '@chobantonov/jsonforms-vue-renderer-common';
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
  picker,
  selection,
  isDateDisabled,
} = useAntdvTemporalCell(props as RendererProps<ControlElement>, 'date');
</script>
