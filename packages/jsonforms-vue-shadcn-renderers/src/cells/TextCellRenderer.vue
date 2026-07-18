<template>
  <CellContent :errors="cell.errors">
    <ClearableField
      :show="clearable && cell.data !== '' && cell.data != null"
      :disabled="isInputDisabled(cell)"
      @clear="onChange(clearValue)"
    >
      <Input
        :id="inputId(cell)"
        :disabled="isInputDisabled(cell)"
        :readonly="cell.readonly"
        :placeholder="appliedOptions.placeholder"
        :maxlength="appliedOptions.restrict ? cell.schema.maxLength : undefined"
        :aria-invalid="!!cell.errors"
        :value="cell.data ?? ''"
        @input="onChange(($event.target as HTMLInputElement).value)"
        @focus="handleFocus"
        @blur="handleBlur"
      />
    </ClearableField>
  </CellContent>
</template>
<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { Input } from '../components/ui/input';
import ClearableField from '../controls/ClearableField.vue';
import { determineClearValue } from '../util';
import CellContent from './CellContent.vue';
import { inputId, isInputDisabled, useShadcnCell } from './common';
const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const { cell, appliedOptions, clearable, handleBlur, handleFocus, onChange } = useShadcnCell(
  useJsonFormsCell(props as RendererProps<ControlElement>),
  (value) => value || clearValue,
  300,
);
</script>
