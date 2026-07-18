<template>
  <CellContent :errors="cell.errors">
    <InputNumber
      :id="inputId(cell)"
      :disabled="isInputDisabled(cell)"
      :readonly="cell.readonly"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :model-value="cell.data"
      :min="cell.schema.minimum"
      :max="cell.schema.maximum"
      :step="appliedOptions.step ?? 1"
      :maxFractionDigits="0"
      fluid
      v-bind="primevueProps('InputNumber')"
      @update:model-value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </CellContent>
</template>

<script lang="ts">
import { type ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsCell,
  type RendererProps,
} from '@jsonforms/vue';
import { defineComponent } from 'vue';
import InputNumber from 'primevue/inputnumber';
import CellContent from './CellContent.vue';
import { determineClearValue } from '../util';
import {
  inputId,
  isInputDisabled,
  numberValue,
  usePrimeVueCell,
} from './common';

export default defineComponent({
  name: 'integer-cell-renderer',
  components: { CellContent, InputNumber },
  props: { ...rendererProps<ControlElement>() },
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue(undefined);
    return {
      ...usePrimeVueCell(
        useJsonFormsCell(props),
        (value) => numberValue(value, clearValue),
        300,
      ),
      inputId,
      isInputDisabled,
    };
  },
});
</script>
