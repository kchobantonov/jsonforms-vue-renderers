<template>
  <CellContent :errors="cell.errors">
    <ClearableTextField
      :show="clearable && !isInputDisabled(cell) && choice.canClear.value"
      restore-focus
      trailing-icon
      @clear="choice.clear"
    >
      <Select
        :id="inputId(cell)"
        :disabled="isInputDisabled(cell)"
        :autofocus="appliedOptions.focus"
        :placeholder="appliedOptions.placeholder"
        :value="choice.selected.value"
        :options="choice.indexed.value"
        :show-search="appliedOptions.autocomplete === true"
        :filter-option="filterOption"
        :not-found-content="search.empty.value"
        style="width: 100%"
        v-bind="antdvProps('Select')"
        @update:value="choice.select"
        @focus="handleFocus"
        @blur="handleBlur"
        :allow-clear="false"
      />
    </ClearableTextField>
  </CellContent>
</template>

<script setup lang="ts">
import ClearableTextField from '../controls/ClearableTextField.vue';
import { useChoiceOptions, useChoiceSearch } from '@chobantonov/jsonforms-vue-renderer-common';
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsOneOfEnumCell, type RendererProps } from '@jsonforms/vue';
import { Select } from 'ant-design-vue';
import { determineClearValue } from '../util';
import CellContent from './CellContent.vue';
import { inputId, isInputDisabled, useAntdvCell } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const { cell, antdvProps, appliedOptions, clearable, handleBlur, handleFocus, onChange } =
  useAntdvCell(useJsonFormsOneOfEnumCell(props as RendererProps<ControlElement>));
const choice = useChoiceOptions(cell, onChange, clearValue);
const search = useChoiceSearch();
const filterOption = (query: string, option?: { label?: string }) =>
  search.matches(option?.label, query);
</script>
