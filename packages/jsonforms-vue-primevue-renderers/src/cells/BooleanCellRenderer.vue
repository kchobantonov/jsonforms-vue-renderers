<template>
  <Checkbox
    :id="inputId(cell)"
    :disabled="isInputDisabled(cell)"
    :model-value="cell.data"
    :indeterminate="cell.data === undefined"
    :binary="true"
    v-bind="primevueProps('Checkbox')"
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
import Checkbox from 'primevue/checkbox';
import { inputId, isInputDisabled, usePrimeVueCell } from './common';

export default defineComponent({
  name: 'boolean-cell-renderer',
  components: { Checkbox },
  props: { ...rendererProps<ControlElement>() },
  setup(props: RendererProps<ControlElement>) {
    return {
      ...usePrimeVueCell(useJsonFormsCell(props)),
      inputId,
      isInputDisabled,
    };
  },
});
</script>
