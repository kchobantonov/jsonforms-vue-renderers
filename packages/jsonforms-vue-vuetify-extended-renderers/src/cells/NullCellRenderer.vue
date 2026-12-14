<template>
  <CellContent :errors="cell.errors">
    <PrimitiveField
      kind="null"
      :value="cell.data"
      :path="cell.path"
      :disabled="!cell.enabled || cell.readonly"
      :clearable="clearable"
      :input-props="inputProps"
      @change="onChange"
    />
  </CellContent>
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import PrimitiveField from '../components/PrimitiveField.vue';
import CellContent from './CellContent.vue';
import { useVuetifyExtendedCell } from './common';
import { computed } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const { cell, appliedOptions, clearable, onChange, vuetifyProps, handleFocus, handleBlur } =
  useVuetifyExtendedCell(useJsonFormsCell(props as RendererProps<ControlElement>));
const inputProps = computed(() => ({
  ...vuetifyProps('v-checkbox'),
  id: cell.value.id + '-input',
  'aria-label': cell.value.schema.title,
  'aria-invalid': !!cell.value.errors || undefined,
  autofocus: appliedOptions.value.focus,
  density: 'compact',
  hideDetails: true,
  onFocus: handleFocus,
  onBlur: handleBlur,
}));
</script>
