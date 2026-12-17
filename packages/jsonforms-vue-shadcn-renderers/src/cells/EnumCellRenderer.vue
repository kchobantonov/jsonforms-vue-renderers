<template>
  <CellContent :errors="cell.errors" :error-id="errorId">
    <ClearableField
      select
      :show="clearable && choice.canClear.value"
      :disabled="!permission.editable"
      @clear="choice.clear"
    >
      <Input
        v-if="permission.readonly && !permission.disabled"
        :id="inputId(cell)"
        :model-value="choice.selectedText.value"
        :aria-label="accessibleLabel"
        :placeholder="appliedOptions.placeholder"
        v-bind="feedbackProps({})"
        :autofocus="appliedOptions.focus"
        readonly
      />
      <SearchableChoice
        v-else-if="searchable"
        :id="inputId(cell)"
        :disabled="permission.disabled"
        :invalid="!!cell.errors"
        :label="accessibleLabel"
        :described-by="feedbackProps({})['aria-describedby']"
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
        :aria-label="accessibleLabel"
        :value="choice.selected.value ?? ''"
        v-bind="nativeSelectProps"
        :disabled="permission.disabled"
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
import {
  useCellFeedbackDescription,
  useDropdownChoice,
  useTableCellLabel,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import type { ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsEnumCell,
  useJsonFormsOneOfEnumCell,
  type RendererProps,
} from '@jsonforms/vue';
import { NativeSelect } from '@jsonforms-vue-shadcn-ui/native-select';
import { computed } from 'vue';
import ClearableField from '../controls/ClearableField.vue';
import { determineClearValue } from '../util';
import CellContent from './CellContent.vue';
import { inputId, useShadcnCell } from './common';
import SearchableChoice from '../controls/SearchableChoice.vue';

const props = defineProps({ ...rendererProps<ControlElement>(), oneOf: Boolean });
const useChoice = props.oneOf ? useJsonFormsOneOfEnumCell : useJsonFormsEnumCell;
const clearValue = determineClearValue('');
const binding = useShadcnCell(useChoice(props as RendererProps<ControlElement>), (value) => value);
const { cell, appliedOptions, clearable, onChange, shadcnProps } = binding;
const change = (event: Event) => {
  const value = (event.target as HTMLSelectElement).value;
  choice.select(value);
};
const searchable = computed(() => appliedOptions.value.autocomplete === true);
const native = computed(() => shadcnProps(searchable.value ? 'ComboboxRoot' : 'NativeSelect'));
const tableCellLabel = useTableCellLabel();
const accessibleLabel = computed(
  () => native.value['aria-label'] ?? tableCellLabel() ?? cell.value.schema.title,
);
const { choice, permission } = useDropdownChoice(cell, () => [native.value], onChange, clearValue);
const { errorId, feedbackProps } = useCellFeedbackDescription(cell);
const nativeSelectProps = computed(() => {
  const props = native.value;
  return { ...props, ...feedbackProps(props) };
});
</script>
