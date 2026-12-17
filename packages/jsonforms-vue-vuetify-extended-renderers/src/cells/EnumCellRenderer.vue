<template>
  <CellContent :errors="cell.errors" :error-id="errorId">
    <ClearableField
      :editor="searchable ? VAutocomplete : VSelect"
      :id="inputId(cell)"
      :aria-label="tableCellLabel() ?? cell.schema.title"
      :model-value="choice.selected.value"
      :items="choice.indexed.value"
      item-title="label"
      item-value="value"
      :placeholder="appliedOptions.placeholder"
      :clearable="clearable"
      :can-clear="choice.canClear.value"
      :autofocus="appliedOptions.focus"
      density="compact"
      hide-details
      v-bind="{ ...selectProps, ...feedbackProps(selectProps) }"
      :disabled="permission.disabled"
      :readonly="permission.readonly"
      @update:model-value="choice.select"
    />
  </CellContent>
</template>
<script setup lang="ts">
import ClearableField from '../components/ClearableField.vue';
import {
  choicePermissions,
  useCellFeedbackDescription,
  useTableCellLabel,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsEnumCell,
  useJsonFormsOneOfEnumCell,
  type RendererProps,
} from '@jsonforms/vue';
import { computed } from 'vue';
import { VAutocomplete, VSelect } from 'vuetify/components';
import { useVuetifyChoiceSearch } from '../util/choiceSearch';
import CellContent from './CellContent.vue';
import { inputId, useVuetifyChoiceCellOptions, useVuetifyExtendedCell } from './common';
const props = defineProps({ ...rendererProps<ControlElement>(), oneOf: Boolean });
const bindCell = props.oneOf ? useJsonFormsOneOfEnumCell : useJsonFormsEnumCell;
const { cell, appliedOptions, clearable, onChange, vuetifyProps } = useVuetifyExtendedCell(
  bindCell(props as RendererProps<ControlElement>),
);
const { errorId, feedbackProps } = useCellFeedbackDescription(cell);
const tableCellLabel = useTableCellLabel();
const search = useVuetifyChoiceSearch();
const searchable = computed(() => appliedOptions.value.autocomplete === true);
const native = computed(() => vuetifyProps(searchable.value ? 'v-autocomplete' : 'v-select'));
const permission = computed(() => choicePermissions(cell.value, native.value));
const choice = useVuetifyChoiceCellOptions(cell, (value) => {
  if (permission.value.editable) onChange(value);
});
const selectProps = computed(() =>
  searchable.value ? { ...search.value, ...native.value } : native.value,
);
</script>
