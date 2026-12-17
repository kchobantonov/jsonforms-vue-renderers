<template>
  <CellContent :errors="cell.errors" :error-id="errorId">
    <ChoiceField
      :id="inputId(cell)"
      :target="cell"
      :options="appliedOptions"
      :native-props="antdvProps('Select')"
      :label="tableCellLabel() ?? cell.schema.title"
      :clearable="clearable"
      :invalid="!!cell.errors"
      :error-id="errorId"
      @change="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </CellContent>
</template>

<script setup lang="ts">
import ChoiceField from '../controls/ChoiceField.vue';
import {
  useCellFeedbackDescription,
  useTableCellLabel,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { type ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsEnumCell,
  useJsonFormsOneOfEnumCell,
  type RendererProps,
} from '@jsonforms/vue';
import CellContent from './CellContent.vue';
import { inputId, useAntdvCell } from './common';

const props = defineProps({ ...rendererProps<ControlElement>(), oneOf: Boolean });
const useChoice = props.oneOf ? useJsonFormsOneOfEnumCell : useJsonFormsEnumCell;
const { cell, antdvProps, appliedOptions, clearable, handleBlur, handleFocus, onChange } =
  useAntdvCell(useChoice(props as RendererProps<ControlElement>));
const { errorId } = useCellFeedbackDescription(cell);
const tableCellLabel = useTableCellLabel();
</script>
