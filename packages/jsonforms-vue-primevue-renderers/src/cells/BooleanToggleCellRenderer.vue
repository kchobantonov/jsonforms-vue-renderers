<template>
  <ToggleSwitch
    :id="inputId(cell)"
    :disabled="isInputDisabled(cell)"
    :model-value="cell.data"
    :true-value="true"
    :false-value="false"
    v-bind="primevueProps('ToggleSwitch')"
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
import ToggleSwitch from 'primevue/toggleswitch';
import { inputId, isInputDisabled, usePrimeVueCell } from './common';

export default defineComponent({
  name: 'boolean-toggle-cell-renderer',
  components: { ToggleSwitch },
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
