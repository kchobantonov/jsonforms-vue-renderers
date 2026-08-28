<template>
  <CellContent :errors="cell.errors">
    <ClearableField
      select
      :show="clearable && cell.data !== '' && cell.data != null"
      :disabled="isInputDisabled(cell)"
      @clear="onChange(clearValue)"
    >
      <NativeSelect
        :id="inputId(cell)"
        class="jsonforms-shadcn-native-select"
        :disabled="isInputDisabled(cell)"
        :aria-invalid="!!cell.errors"
        :value="serializedValue"
        v-bind="shadcnProps('NativeSelect')"
        @change="change"
      >
        <option value="">{{ appliedOptions.placeholder ?? 'Select...' }}</option>
        <option
          v-for="(option, index) in options"
          :key="String(option.value)"
          :value="String(index)"
        >
          {{ option.label }}
        </option>
      </NativeSelect>
    </ClearableField>
  </CellContent>
</template>
<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsOneOfEnumCell, type RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';
import { NativeSelect } from '@jsonforms-vue-shadcn-ui/native-select';
import ClearableField from '../controls/ClearableField.vue';
import { determineClearValue } from '../util';
import CellContent from './CellContent.vue';
import { inputId, isInputDisabled, useShadcnCell } from './common';
const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const binding = useShadcnCell(
  useJsonFormsOneOfEnumCell(props as RendererProps<ControlElement>),
  (value) => value,
);
const { cell, appliedOptions, clearable, options, onChange, shadcnProps } = binding;
const serializedValue = computed(() => {
  const index = options.value.findIndex((option: any) => Object.is(option.value, cell.value.data));
  return index < 0 ? '' : String(index);
});
const change = (event: Event) => {
  const value = (event.target as HTMLSelectElement).value;
  onChange(value === '' ? clearValue : options.value[Number(value)]?.value);
};
</script>
