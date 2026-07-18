<template>
  <CellContent :errors="cell.errors">
  <Checkbox
    :id="inputId(cell)"
    :checked="!!cell.data"
    :disabled="isInputDisabled(cell)"
    v-bind="antdvProps('Checkbox')"
    @update:checked="onChange"
    @focus="handleFocus"
    @blur="handleBlur"
  />
  </CellContent>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsCell,
  type RendererProps,
} from '@jsonforms/vue';
import { Checkbox } from 'ant-design-vue';
import CellContent from './CellContent.vue';
import { inputId, isInputDisabled, useAntdvCell } from './common';

const props = defineProps(rendererProps<ControlElement>());
const { cell, antdvProps, handleBlur, handleFocus, onChange } = useAntdvCell(
  useJsonFormsCell(props as RendererProps<ControlElement>),
);
</script>
