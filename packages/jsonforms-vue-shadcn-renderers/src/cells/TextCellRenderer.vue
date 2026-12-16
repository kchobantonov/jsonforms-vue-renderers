<template>
  <CellContent :errors="errors" :error-id="errorId">
    <ClearableField :show="clearable && !!value" @clear="clearText">
      <Input
        :id="inputId(cell)"
        :disabled="isReadonlyInputDisabled(cell)"
        :readonly="cell.readonly"
        :autofocus="appliedOptions.focus"
        :placeholder="placeholder"
        :value="value"
        :list="suggestions ? cell.id + '-suggestions' : undefined"
        v-bind="fieldProps(shadcnProps('Input'))"
        @input="commitText(($event.target as HTMLInputElement).value)"
        @focus="handleFocus"
        @blur="handleBlur"
      />
    </ClearableField>
    <datalist v-if="suggestions" :id="cell.id + '-suggestions'">
      <option v-for="value in suggestions" :key="value" :value="value" />
    </datalist>
  </CellContent>
</template>
<script setup lang="ts">
import {
  isReadonlyInputDisabled,
  useTextCellInput,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import ClearableField from '../controls/ClearableField.vue';
import { determineClearValue } from '../util';
import CellContent from './CellContent.vue';
import { inputId, useShadcnCell } from './common';
const props = defineProps({ ...rendererProps<ControlElement>(), errors: String });
const clearValue = determineClearValue('');
const binding = useShadcnCell(
  useJsonFormsCell(props as RendererProps<ControlElement>),
  (value) => value || clearValue,
  300,
);
const { cell, appliedOptions, clearable, handleFocus, handleBlur, shadcnProps } = binding;
const { value, clearText, commitText, fieldProps, errorId, suggestions, errors, placeholder } =
  useTextCellInput(binding);
</script>
