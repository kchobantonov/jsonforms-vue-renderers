<template>
  <CellContent :errors="cell.errors"
    ><ClearableField
      :editor="searchable ? VAutocomplete : VSelect"
      :id="inputId(cell)"
      :disabled="isInputDisabled(cell)"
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
      v-bind="selectProps"
      @update:model-value="choice.select"
  /></CellContent>
</template>
<script setup lang="ts">
import ClearableField from '../components/ClearableField.vue';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsOneOfEnumCell, type RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';
import { VAutocomplete, VSelect } from 'vuetify/components';
import { useVuetifyChoiceSearch } from '../util/choiceSearch';
import CellContent from './CellContent.vue';
import {
  inputId,
  isInputDisabled,
  useVuetifyChoiceCellOptions,
  useVuetifyExtendedCell,
} from './common';
const props = defineProps(rendererProps<ControlElement>());
const { cell, appliedOptions, clearable, onChange, vuetifyProps } = useVuetifyExtendedCell(
  useJsonFormsOneOfEnumCell(props as RendererProps<ControlElement>),
);
const choice = useVuetifyChoiceCellOptions(cell, onChange);
const search = useVuetifyChoiceSearch();
const searchable = computed(() => appliedOptions.value.autocomplete === true);
const selectProps = computed(() =>
  searchable.value
    ? { ...search.value, ...vuetifyProps('v-autocomplete') }
    : vuetifyProps('v-select'),
);
</script>
