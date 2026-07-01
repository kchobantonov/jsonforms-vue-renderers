<template>
  <InputText
    :id="inputId(cell)"
    :disabled="isInputDisabled(cell)"
    :readonly="cell.readonly"
    :autofocus="appliedOptions.focus"
    :placeholder="appliedOptions.placeholder"
    :model-value="cell.data ?? ''"
    :maxlength="appliedOptions.restrict ? cell.schema.maxLength : undefined"
    fluid
    v-bind="primevueProps('InputText')"
    @update:model-value="onChange"
    @focus="handleFocus"
    @blur="handleBlur"
  />
</template>

<script lang="ts">
import { type ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsCell,
  type RendererProps,
} from '@jsonforms/vue';
import { defineComponent } from 'vue';
import InputText from 'primevue/inputtext';
import { determineClearValue } from '../util';
import { inputId, isInputDisabled, usePrimeVueCell } from './common';

export default defineComponent({
  name: 'text-cell-renderer',
  components: { InputText },
  props: { ...rendererProps<ControlElement>() },
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue('');
    return {
      ...usePrimeVueCell(
        useJsonFormsCell(props),
        (value) => value || clearValue,
        300,
      ),
      inputId,
      isInputDisabled,
    };
  },
});
</script>
