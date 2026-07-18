<template>
  <CellContent :errors="cell.errors">
    <Select
      :id="inputId(cell)"
      :disabled="isInputDisabled(cell)"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :value="cell.data"
      :options="selectOptions(cell)"
      :allow-clear="clearable"
      style="width: 100%"
      v-bind="antdvProps('Select')"
      @update:value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </CellContent>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsOneOfEnumCell, type RendererProps } from '@jsonforms/vue';
import { Select } from 'ant-design-vue';
import { determineClearValue } from '../util';
import CellContent from './CellContent.vue';
import { inputId, isInputDisabled, selectOptions, useAntdvCell } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const { cell, antdvProps, appliedOptions, clearable, handleBlur, handleFocus, onChange } =
  useAntdvCell(useJsonFormsOneOfEnumCell(props as RendererProps<ControlElement>), (value) =>
    value === null ? clearValue : value,
  );
</script>
