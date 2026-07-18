<template>
  <CellContent :errors="cell.errors">
    <Input
      :id="inputId(cell)"
      :disabled="isInputDisabled(cell)"
      :readonly="cell.readonly"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :value="cell.data ?? ''"
      :maxlength="appliedOptions.restrict ? cell.schema.maxLength : undefined"
      :allow-clear="clearable"
      v-bind="antdvProps('Input')"
      @update:value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </CellContent>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { Input } from 'ant-design-vue';
import { determineClearValue } from '../util';
import CellContent from './CellContent.vue';
import { inputId, isInputDisabled, useAntdvCell } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const { cell, antdvProps, appliedOptions, clearable, handleBlur, handleFocus, onChange } =
  useAntdvCell(
    useJsonFormsCell(props as RendererProps<ControlElement>),
    (value) => value || clearValue,
    300,
  );
</script>
