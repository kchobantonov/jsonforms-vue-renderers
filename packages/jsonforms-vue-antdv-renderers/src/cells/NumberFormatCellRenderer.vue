<template>
  <CellContent :errors="cell.errors">
    <InputNumber
      :id="inputId(cell)"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :value="cell.data"
      :min="cell.schema.minimum"
      :max="cell.schema.maximum"
      :step="appliedOptions.step ?? undefined"
      style="width: 100%"
      v-bind="antdvProps('InputNumber')"
      :disabled="isReadonlyInputDisabled(cell)"
      :readonly="cell.readonly"
      @update:value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </CellContent>
</template>

<script setup lang="ts">
import { isReadonlyInputDisabled } from '@chobantonov/jsonforms-vue-renderer-common';
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { InputNumber } from 'ant-design-vue';
import { numberValue } from '../controls/common';
import { determineClearValue } from '../util';
import CellContent from './CellContent.vue';
import { inputId, useAntdvCell } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue(undefined);
const { cell, antdvProps, appliedOptions, handleBlur, handleFocus, onChange } = useAntdvCell(
  useJsonFormsCell(props as RendererProps<ControlElement>),
  (value) => numberValue(value, clearValue),
  300,
);
</script>
