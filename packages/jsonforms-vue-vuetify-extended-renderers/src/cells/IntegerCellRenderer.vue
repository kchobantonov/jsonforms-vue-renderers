<template>
  <CellContent :errors="cell.errors"
    ><v-text-field
      :id="inputId(cell)"
      type="number"
      :disabled="isInputDisabled(cell)"
      :model-value="cell.data ?? ''"
      :clearable="clearable"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :min="cell.schema.minimum"
      :max="cell.schema.maximum"
      :step="appliedOptions.step ?? 1"
      density="compact"
      hide-details
      v-bind="vuetifyProps('v-text-field')"
      @update:model-value="change"
  /></CellContent>
</template>
<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { VTextField } from 'vuetify/components';
import CellContent from './CellContent.vue';
import { inputId, isInputDisabled, useVuetifyExtendedCell } from './common';
const props = defineProps(rendererProps<ControlElement>());
const { cell, appliedOptions, clearable, onChange, vuetifyProps } = useVuetifyExtendedCell(
  useJsonFormsCell(props as RendererProps<ControlElement>),
  (v) => (v === '' || v == null ? undefined : Number.parseInt(v, 10)),
  300,
);
const change = (v: string | null) => onChange(v);
</script>
