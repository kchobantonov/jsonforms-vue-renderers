<template>
  <CellContent :errors="cell.errors">
    <Select
      :id="inputId(cell)"
      :disabled="isInputDisabled(cell)"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :model-value="cell.data"
      :options="cell.options"
      optionLabel="label"
      optionValue="value"
      append-to="self"
      fluid
      :showClear="clearable"
      v-bind="primevueProps('Select')"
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
  useJsonFormsEnumCell,
  type RendererProps,
} from '@jsonforms/vue';
import { defineComponent } from 'vue';
import Select from 'primevue/select';
import CellContent from './CellContent.vue';
import { determineClearValue } from '../util';
import { inputId, isInputDisabled, usePrimeVueCell } from './common';

export default defineComponent({
  name: 'enum-cell-renderer',
  components: { CellContent, Select },
  props: { ...rendererProps<ControlElement>() },
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue('');
    return {
      ...usePrimeVueCell(useJsonFormsEnumCell(props), (value) =>
        value === null ? clearValue : value,
      ),
      inputId,
      isInputDisabled,
    };
  },
});
</script>
