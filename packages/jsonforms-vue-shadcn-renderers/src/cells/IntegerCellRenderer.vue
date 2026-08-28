<template>
  <CellContent :errors="cell.errors">
    <ClearableField
      :show="clearable && cell.data !== '' && cell.data != null"
      :disabled="isInputDisabled(cell)"
      @clear="onChange(clearValue)"
    >
      <Input
        :id="inputId(cell)"
        type="number"
        :disabled="isInputDisabled(cell)"
        :readonly="cell.readonly"
        :autofocus="appliedOptions.focus"
        :placeholder="appliedOptions.placeholder"
        :aria-invalid="!!cell.errors"
        :value="cell.data ?? ''"
        :min="cell.schema.minimum"
        :max="cell.schema.maximum"
        :step="appliedOptions.step ?? 1"
        v-bind="shadcnProps('NumberInput')"
        @input="change(($event.target as HTMLInputElement).value)"
        @focus="handleFocus"
        @blur="handleBlur"
      />
    </ClearableField>
  </CellContent>
</template>
<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import ClearableField from '../controls/ClearableField.vue';
import { determineClearValue } from '../util';
import CellContent from './CellContent.vue';
import { inputId, isInputDisabled, numberValue, useShadcnCell } from './common';
const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue(undefined);
const { cell, appliedOptions, clearable, handleBlur, handleFocus, onChange, shadcnProps } =
  useShadcnCell(
    useJsonFormsCell(props as RendererProps<ControlElement>),
    (value) => numberValue(value, clearValue),
    300,
  );
const change = (value: string) => onChange(value === '' ? clearValue : Number.parseInt(value, 10));
</script>
