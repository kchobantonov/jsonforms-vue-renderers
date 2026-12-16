<template>
  <CellContent :errors="errors" :error-id="errorId">
    <ClearableTextField :show="clearable && !isInputDisabled(cell) && !!value" @clear="clearText">
      <component
        :is="editor"
        :id="inputId(cell)"
        :disabled="isReadonlyInputDisabled(cell)"
        :readonly="cell.readonly"
        :autofocus="appliedOptions.focus"
        :placeholder="placeholder"
        :value="value"
        style="width: 100%"
        v-bind="fieldProps(editorProps)"
        :allow-clear="false"
        @update:value="commitText"
        @focus="handleFocus"
        @blur="handleBlur"
      />
    </ClearableTextField>
  </CellContent>
</template>

<script setup lang="ts">
import {
  isReadonlyInputDisabled,
  useTextCellInput,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { AutoComplete, Input } from 'ant-design-vue';
import { computed } from 'vue';
import ClearableTextField from '../controls/ClearableTextField.vue';
import { determineClearValue } from '../util';
import CellContent from './CellContent.vue';
import { inputId, isInputDisabled, useAntdvCell } from './common';

const props = defineProps({ ...rendererProps<ControlElement>(), errors: String });
const clearValue = determineClearValue('');
const binding = useAntdvCell(
  useJsonFormsCell(props as RendererProps<ControlElement>),
  (value) => value || clearValue,
  300,
);
const { cell, appliedOptions, clearable, handleFocus, handleBlur, antdvProps } = binding;
const { value, clearText, commitText, fieldProps, errorId, suggestions, errors, placeholder } =
  useTextCellInput(binding);
const editor = computed(() => (suggestions.value ? AutoComplete : Input));
const editorProps = computed(() =>
  suggestions.value
    ? { options: suggestions.value.map((value) => ({ value })), ...antdvProps('AutoComplete') }
    : antdvProps('Input'),
);
</script>
