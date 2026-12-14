<template>
  <CellContent :errors="cell.errors">
    <ClearableField
      select
      :show="clearable && choice.canClear.value"
      :disabled="isInputDisabled(cell)"
      @clear="choice.clear"
    >
      <SearchableChoice
        v-if="appliedOptions.autocomplete === true"
        :id="inputId(cell)"
        :disabled="isInputDisabled(cell)"
        :invalid="!!cell.errors"
        :autofocus="appliedOptions.focus"
        :placeholder="appliedOptions.placeholder"
        :model-value="choice.selected.value"
        :options="choice.indexed.value"
        @update:model-value="choice.select"
      />
      <NativeSelect
        v-else
        :id="inputId(cell)"
        class="jsonforms-shadcn-native-select"
        :disabled="isInputDisabled(cell)"
        :aria-invalid="!!cell.errors"
        :value="choice.selected.value ?? ''"
        v-bind="shadcnProps('NativeSelect')"
        @change="change"
      >
        <option value="">{{ appliedOptions.placeholder ?? 'Select...' }}</option>
        <option
          v-for="option in choice.indexed.value"
          :key="String(option.value)"
          :value="option.value"
        >
          {{ option.label }}
        </option>
      </NativeSelect>
    </ClearableField>
  </CellContent>
</template>
<script setup lang="ts">
import { useChoiceOptions } from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsOneOfEnumCell, type RendererProps } from '@jsonforms/vue';
import { NativeSelect } from '@jsonforms-vue-shadcn-ui/native-select';
import ClearableField from '../controls/ClearableField.vue';
import { determineClearValue } from '../util';
import CellContent from './CellContent.vue';
import { inputId, isInputDisabled, useShadcnCell } from './common';
import SearchableChoice from '../controls/SearchableChoice.vue';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const binding = useShadcnCell(
  useJsonFormsOneOfEnumCell(props as RendererProps<ControlElement>),
  (value) => value,
);
const { cell, appliedOptions, clearable, onChange, shadcnProps } = binding;
const change = (event: Event) => {
  const value = (event.target as HTMLSelectElement).value;
  choice.select(value);
};
const choice = useChoiceOptions(cell, onChange, clearValue);
</script>
