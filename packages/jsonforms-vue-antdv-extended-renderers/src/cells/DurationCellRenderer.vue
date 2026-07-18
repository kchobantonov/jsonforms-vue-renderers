<template>
  <AntdvCellContent :errors="cell.errors">
    <Input
      :id="antdvCellInputId(cell)"
      :value="typeof cell.data === 'string' ? cell.data : ''"
      :disabled="isAntdvCellInputDisabled(cell)"
      :readonly="cell.readonly"
      :placeholder="appliedOptions.placeholder ?? 'P1Y2M3DT4H5M6S'"
      :status="cell.errors ? 'error' : undefined"
      :allow-clear="clearable"
      v-bind="antdvProps('Input')"
      @update:value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </AntdvCellContent>
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import {
  AntdvCellContent,
  antdvCellInputId,
  determineClearValue,
  isAntdvCellInputDisabled,
  useAntdvCell,
} from '@chobantonov/jsonforms-vue-antdv-renderers';
import { Input } from 'ant-design-vue';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const { cell, antdvProps, appliedOptions, clearable, handleBlur, handleFocus, onChange } =
  useAntdvCell(
    useJsonFormsCell(props as RendererProps<ControlElement>),
    (value) => value || clearValue,
    300,
  );
</script>
