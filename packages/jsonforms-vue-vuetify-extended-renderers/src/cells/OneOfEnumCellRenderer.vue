<template>
  <CellContent :errors="cell.errors"
    ><v-select
      :id="inputId(cell)"
      :disabled="isInputDisabled(cell)"
      :model-value="cell.data"
      :items="options"
      item-title="label"
      item-value="value"
      :placeholder="appliedOptions.placeholder"
      :clearable="clearable"
      :autofocus="appliedOptions.focus"
      density="compact"
      hide-details
      v-bind="vuetifyProps('v-select')"
      @update:model-value="onChange"
  /></CellContent>
</template>
<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsOneOfEnumCell, type RendererProps } from '@jsonforms/vue';
import { VSelect } from 'vuetify/components';
import CellContent from './CellContent.vue';
import { inputId, isInputDisabled, useVuetifyExtendedCell } from './common';
const props = defineProps(rendererProps<ControlElement>());
const { cell, appliedOptions, clearable, options, onChange, vuetifyProps } = useVuetifyExtendedCell(
  useJsonFormsOneOfEnumCell(props as RendererProps<ControlElement>),
  (v) => v ?? '',
);
</script>
