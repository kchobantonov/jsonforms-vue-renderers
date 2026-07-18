<template>
  <PrimeVueCellContent :errors="cell.errors">
    <InputText
      :id="primeVueCellInputId(cell)"
      :model-value="typeof cell.data === 'string' ? cell.data : ''"
      :disabled="isPrimeVueCellInputDisabled(cell)"
      :readonly="cell.readonly"
      :placeholder="appliedOptions.placeholder ?? 'P1Y2M3DT4H5M6S'"
      :invalid="!!cell.errors"
      fluid
      v-bind="primevueProps('InputText')"
      @update:model-value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </PrimeVueCellContent>
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import {
  PrimeVueCellContent,
  determineClearValue,
  isPrimeVueCellInputDisabled,
  primeVueCellInputId,
  usePrimeVueCell,
} from '@chobantonov/jsonforms-vue-primevue-renderers';
import InputText from 'primevue/inputtext';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const { cell, appliedOptions, handleBlur, handleFocus, onChange, primevueProps } = usePrimeVueCell(
  useJsonFormsCell(props as RendererProps<ControlElement>),
  (value) => value || clearValue,
  300,
);
</script>
