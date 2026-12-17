<template>
  <CellContent :errors="cell.errors">
    <TemporalPicker
      :mode="mode"
      v-bind="pickerOptions"
      :model-value="cell.data"
      :schema="cell.schema"
      :id="inputId(cell)"
      :path="cell.path"
      :input-props="inputProps"
      :disabled="isReadonlyInputDisabled(cell)"
      :readonly="cell.readonly"
      :clearable="clearable"
      :invalid="!!cell.errors"
      @update:model-value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </CellContent>
</template>
<script setup lang="ts">
import {
  isReadonlyInputDisabled,
  useTableCellLabel,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import TemporalPicker from '../components/TemporalPicker.vue';
import {
  type TemporalMode,
  useTemporalPickerOptions,
} from '../components/useTemporalPickerOptions';
import { determineClearValue } from '../util';
import CellContent from './CellContent.vue';
import { inputId, useShadcnCell } from './common';
import type { PropType } from 'vue';
import { computed } from 'vue';

const props = defineProps({
  ...rendererProps<ControlElement>(),
  mode: { type: String as PropType<TemporalMode>, required: true },
});
const clearValue = determineClearValue('');
const { cell, appliedOptions, clearable, handleBlur, handleFocus, onChange, shadcnProps } =
  useShadcnCell(
    useJsonFormsCell(props as RendererProps<ControlElement>),
    (value) => value || clearValue,
  );
const pickerOptions = useTemporalPickerOptions(props.mode, appliedOptions);
const tableCellLabel = useTableCellLabel();
const inputProps = computed(() => ({
  'aria-label': tableCellLabel() ?? cell.value.schema.title,
  ...shadcnProps('Input'),
}));
</script>
