<template>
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
</template>

<script lang="ts">
import { type ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsOneOfEnumCell,
  type RendererProps,
} from '@jsonforms/vue';
import { defineComponent } from 'vue';
import Select from 'primevue/select';
import { determineClearValue } from '../util';
import { inputId, isInputDisabled, usePrimeVueCell } from './common';

export default defineComponent({
  name: 'one-of-enum-cell-renderer',
  components: { Select },
  props: { ...rendererProps<ControlElement>() },
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue('');
    return {
      ...usePrimeVueCell(
        useJsonFormsOneOfEnumCell(props),
        (value) => (value === null ? clearValue : value),
      ),
      inputId,
      isInputDisabled,
    };
  },
});
</script>
