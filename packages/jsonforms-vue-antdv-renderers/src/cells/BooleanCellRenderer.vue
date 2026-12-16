<template>
  <CellContent :errors="cell.errors">
    <PrimitiveField
      v-bind="primitiveFieldState(cell)"
      :clearable="clearable"
      :toggle="useSwitch"
      :input-props="inputProps"
      @change="onChange"
    />
  </CellContent>
</template>

<script setup lang="ts">
import { primitiveFieldState } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';
import PrimitiveField from '../controls/PrimitiveField.vue';
import CellContent from './CellContent.vue';
import { inputId, useAntdvCell } from './common';

const props = defineProps({ ...rendererProps<ControlElement>(), toggle: Boolean });
const { cell, appliedOptions, clearable, onChange, antdvProps, handleFocus, handleBlur } =
  useAntdvCell(useJsonFormsCell(props as RendererProps<ControlElement>));
const useSwitch = computed(() => props.toggle || appliedOptions.value.toggle === true);
const inputProps = computed(() => ({
  ...antdvProps(useSwitch.value ? 'Switch' : 'Checkbox'),
  id: inputId(cell.value),
  'aria-label': cell.value.schema.title,
  'aria-invalid': !!cell.value.errors || undefined,
  autofocus: appliedOptions.value.focus,
  onFocus: handleFocus,
  onBlur: handleBlur,
}));
</script>
