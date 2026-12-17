<template>
  <CellContent :errors="cell.errors">
    <PrimitiveField
      v-bind="primitiveFieldState(cell)"
      :clearable="clearable"
      :toggle="useSwitch"
      :input-props="inputProps"
      @change="onChange"
    />
  </CellContent>
</template>

<script setup lang="ts">
import {
  primitiveFieldState,
  useBooleanCellPresentation,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';
import PrimitiveField from '../controls/PrimitiveField.vue';
import CellContent from './CellContent.vue';
import { inputId, useShadcnCell } from './common';

const props = defineProps({ ...rendererProps<ControlElement>(), toggle: Boolean });
const { cell, appliedOptions, clearable, onChange, shadcnProps, handleFocus, handleBlur } =
  useShadcnCell(useJsonFormsCell(props as RendererProps<ControlElement>));
const { toggle: useSwitch, tableCellLabel } = useBooleanCellPresentation(
  appliedOptions,
  () => props.toggle,
);
const inputProps = computed(() => ({
  ...shadcnProps(useSwitch.value ? 'SwitchRoot' : 'CheckboxRoot'),
  id: inputId(cell.value),
  'aria-label': tableCellLabel() ?? cell.value.schema.title,
  'aria-invalid': !!cell.value.errors || undefined,
  autofocus: appliedOptions.value.focus,
  onFocus: handleFocus,
  onBlur: handleBlur,
}));
</script>
