<template>
  <CellContent :errors="cell.errors">
    <ClearableField :show="clearable && !!value" @clear="clearText">
      <Input
        :id="inputId(cell)"
        :disabled="isInputDisabled(cell)"
        :readonly="cell.readonly"
        :autofocus="appliedOptions.focus"
        :placeholder="appliedOptions.placeholder"
        :aria-invalid="!!cell.errors"
        :value="value"
        :list="suggestions && !password ? cell.id + '-suggestions' : undefined"
        v-bind="mergeProps(textInput, shadcnProps('Input'), password ? { type: 'password' } : {})"
        @input="commitText(($event.target as HTMLInputElement).value)"
        @focus="handleFocus"
        @blur="handleBlur"
      />
    </ClearableField>
    <datalist v-if="suggestions && !password" :id="cell.id + '-suggestions'">
      <option v-for="value in suggestions" :key="value" :value="value" />
    </datalist>
  </CellContent>
</template>
<script setup lang="ts">
import { useTextInput } from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import every from 'lodash/every';
import isArray from 'lodash/isArray';
import isString from 'lodash/isString';
import { computed, mergeProps } from 'vue';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import ClearableField from '../controls/ClearableField.vue';
import { determineClearValue } from '../util';
import CellContent from './CellContent.vue';
import { inputId, isInputDisabled, useShadcnCell } from './common';
const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const {
  cell,
  appliedOptions,
  clearable,
  handleBlur,
  flushTextChange,
  pendingValue,
  handleFocus,
  onChange,
  shadcnProps,
} = useShadcnCell(
  useJsonFormsCell(props as RendererProps<ControlElement>),
  (value) => value || clearValue,
  300,
);
const suggestions = computed(() => {
  const values = cell.value.uischema.options?.suggestion;
  return isArray(values) && every(values, isString) ? values : undefined;
});
const password = computed(
  () => cell.value.schema.format === 'password' || appliedOptions.value.format === 'password',
);
const {
  value,
  events: textInput,
  clearText,
  commitText,
} = useTextInput(cell, appliedOptions, flushTextChange, onChange, undefined, pendingValue);
</script>
