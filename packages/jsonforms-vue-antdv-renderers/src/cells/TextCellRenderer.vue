<template>
  <CellContent :errors="cell.errors">
    <ClearableTextField :show="clearable && !isInputDisabled(cell) && !!value" @clear="clearText">
      <Input
        :id="inputId(cell)"
        :disabled="isInputDisabled(cell)"
        :readonly="cell.readonly"
        :autofocus="appliedOptions.focus"
        :placeholder="appliedOptions.placeholder"
        :value="value"
        v-bind="mergeProps(textInput, antdvProps('Input'), password ? { type: 'password' } : {})"
        :allow-clear="false"
        @update:value="commitText"
        @focus="handleFocus"
        @blur="handleBlur"
      />
    </ClearableTextField>
  </CellContent>
</template>

<script setup lang="ts">
import { computed, mergeProps } from 'vue';
import { useTextInput } from '@chobantonov/jsonforms-vue-renderer-common';
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { Input } from 'ant-design-vue';
import ClearableTextField from '../controls/ClearableTextField.vue';
import { determineClearValue } from '../util';
import CellContent from './CellContent.vue';
import { inputId, isInputDisabled, useAntdvCell } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const {
  cell,
  antdvProps,
  appliedOptions,
  clearable,
  handleBlur,
  flushTextChange,
  pendingValue,
  handleFocus,
  onChange,
} = useAntdvCell(
  useJsonFormsCell(props as RendererProps<ControlElement>),
  (value) => value || clearValue,
  300,
);
const password = computed(
  () => cell.value.schema.format === 'password' || appliedOptions.value.format === 'password',
);
const {
  value,
  events: textInput,
  clearText,
  commitText,
} = useTextInput(cell, appliedOptions, flushTextChange, onChange, undefined, pendingValue);
</script>
