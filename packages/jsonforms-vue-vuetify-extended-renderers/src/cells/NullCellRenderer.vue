<template>
  <CellContent :errors="cell.errors">
    <PrimitiveField
      kind="null"
      v-bind="primitiveFieldState(cell)"
      :clearable="clearable"
      :input-props="inputProps"
      @change="onChange"
    />
  </CellContent>
</template>

<script setup lang="ts">
import {
  primitiveFieldState,
  useTableCellLabel,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import PrimitiveField from '../components/PrimitiveField.vue';
import CellContent from './CellContent.vue';
import { useVuetifyExtendedCell } from './common';
import { computed } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const { cell, appliedOptions, clearable, onChange, vuetifyProps, handleFocus, handleBlur } =
  useVuetifyExtendedCell(useJsonFormsCell(props as RendererProps<ControlElement>));
const tableCellLabel = useTableCellLabel();
const inputProps = computed(() => ({
  ...vuetifyProps('v-checkbox'),
  id: cell.value.id + '-input',
  'aria-label': tableCellLabel() ?? cell.value.schema.title,
  'aria-invalid': !!cell.value.errors || undefined,
  autofocus: appliedOptions.value.focus,
  density: 'compact',
  hideDetails: true,
  onFocus: handleFocus,
  onBlur: handleBlur,
}));
</script>
