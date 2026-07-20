<template>
  <CellContent :errors="cell.errors"
    ><v-checkbox
      :id="inputId(cell)"
      :disabled="isInputDisabled(cell)"
      :model-value="!!cell.data"
      :autofocus="appliedOptions.focus"
      density="compact"
      hide-details
      v-bind="vuetifyProps('v-checkbox')"
      @update:model-value="onChange"
  /></CellContent>
</template>
<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { VCheckbox } from 'vuetify/components';
import CellContent from './CellContent.vue';
import { inputId, isInputDisabled, useVuetifyExtendedCell } from './common';
const props = defineProps(rendererProps<ControlElement>());
const { cell, appliedOptions, onChange, vuetifyProps } = useVuetifyExtendedCell(
  useJsonFormsCell(props as RendererProps<ControlElement>),
);
</script>
