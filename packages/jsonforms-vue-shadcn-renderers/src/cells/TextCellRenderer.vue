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
        :autofocus="appliedOptions.focus"
        :placeholder="appliedOptions.placeholder"
        :maxlength="appliedOptions.restrict ? cell.schema.maxLength : undefined"
        :aria-invalid="!!cell.errors"
        :value="cell.data ?? ''"
        :list="suggestions ? cell.id + '-suggestions' : undefined"
        v-bind="shadcnProps('Input')"
        @input="onChange(($event.target as HTMLInputElement).value)"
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
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import every from 'lodash/every';
import isArray from 'lodash/isArray';
import isString from 'lodash/isString';
import { computed } from 'vue';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import ClearableField from '../controls/ClearableField.vue';
import { determineClearValue } from '../util';
import CellContent from './CellContent.vue';
import { inputId, isInputDisabled, useShadcnCell } from './common';
const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const { cell, appliedOptions, clearable, handleBlur, handleFocus, onChange, shadcnProps } =
  useShadcnCell(
    useJsonFormsCell(props as RendererProps<ControlElement>),
    (value) => value || clearValue,
    300,
  );
const suggestions = computed(() => {
  const values = cell.value.uischema.options?.suggestion;
  return isArray(values) && every(values, isString) ? values : undefined;
});
</script>
