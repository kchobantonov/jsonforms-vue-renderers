<template>
  <AntdvCellContent :errors="cell.errors">
    <PrimitiveField
      kind="null"
      :value="cell.data"
      :path="cell.path"
      :disabled="!cell.enabled || cell.readonly"
      :clearable="clearable"
      :input-props="inputProps"
      @change="onChange"
    />
  </AntdvCellContent>
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import {
  AntdvCellContent,
  PrimitiveField,
  useAntdvCell,
} from '@chobantonov/jsonforms-vue-antdv-renderers';
import { computed } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const { cell, appliedOptions, clearable, onChange, antdvProps, handleFocus, handleBlur } =
  useAntdvCell(useJsonFormsCell(props as RendererProps<ControlElement>));
const inputProps = computed(() => ({
  ...antdvProps('Checkbox'),
  id: cell.value.id + '-input',
  'aria-label': cell.value.schema.title,
  'aria-invalid': !!cell.value.errors || undefined,
  autofocus: appliedOptions.value.focus,
  onFocus: handleFocus,
  onBlur: handleBlur,
}));
</script>
