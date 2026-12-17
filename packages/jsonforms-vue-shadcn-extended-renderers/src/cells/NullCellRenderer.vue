<template>
  <ShadcnCellContent :errors="cell.errors">
    <PrimitiveField
      kind="null"
      v-bind="primitiveFieldState(cell)"
      :clearable="clearable"
      :input-props="inputProps"
      @change="onChange"
    />
  </ShadcnCellContent>
</template>

<script setup lang="ts">
import {
  primitiveFieldState,
  useTableCellLabel,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import {
  ShadcnCellContent,
  PrimitiveField,
  useShadcnCell,
} from '@chobantonov/jsonforms-vue-shadcn-renderers';
import { computed } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const { cell, appliedOptions, clearable, onChange, shadcnProps, handleFocus, handleBlur } =
  useShadcnCell(useJsonFormsCell(props as RendererProps<ControlElement>));
const tableCellLabel = useTableCellLabel();
const inputProps = computed(() => ({
  ...shadcnProps('checkbox'),
  id: cell.value.id + '-input',
  'aria-label': tableCellLabel() ?? cell.value.schema.title,
  'aria-invalid': !!cell.value.errors || undefined,
  autofocus: appliedOptions.value.focus,
  onFocus: handleFocus,
  onBlur: handleBlur,
}));
</script>
