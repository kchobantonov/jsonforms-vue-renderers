<template>
  <CellContent :errors="cell.errors">
    <PrimitiveField
      :value="cell.data"
      :path="cell.path"
      :disabled="isInputDisabled(cell)"
      :clearable="clearable"
      :toggle="toggle"
      :input-props="inputProps"
      @change="onChange"
    />
  </CellContent>
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';
import PrimitiveField from '../components/PrimitiveField.vue';
import CellContent from './CellContent.vue';
import { inputId, isInputDisabled, useVuetifyExtendedCell } from './common';

const props = defineProps(rendererProps<ControlElement>());
const { cell, appliedOptions, clearable, onChange, vuetifyProps, handleFocus, handleBlur } =
  useVuetifyExtendedCell(useJsonFormsCell(props as RendererProps<ControlElement>));
const toggle = computed(() => appliedOptions.value.toggle === true);
const inputProps = computed(() => ({
  ...vuetifyProps(toggle.value ? 'v-switch' : 'v-checkbox'),
  id: inputId(cell.value),
  'aria-label': cell.value.schema.title,
  'aria-invalid': !!cell.value.errors || undefined,
  autofocus: appliedOptions.value.focus,
  density: 'compact',
  hideDetails: true,
  onFocus: handleFocus,
  onBlur: handleBlur,
}));
</script>
