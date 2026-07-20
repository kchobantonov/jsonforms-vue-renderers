<template>
  <CellContent :errors="cell.errors"
    ><v-text-field
      :id="inputId(cell)"
      :disabled="isInputDisabled(cell)"
      :readonly="cell.readonly"
      :model-value="cell.data ?? ''"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :maxlength="appliedOptions.restrict ? cell.schema.maxLength : undefined"
      :clearable="clearable"
      density="compact"
      hide-details
      v-bind="vuetifyProps('v-text-field')"
      @update:model-value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
  /></CellContent>
</template>
<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { VTextField } from 'vuetify/components';
import CellContent from './CellContent.vue';
import { inputId, isInputDisabled, useVuetifyExtendedCell } from './common';
const props = defineProps(rendererProps<ControlElement>());
const { cell, appliedOptions, clearable, handleBlur, handleFocus, onChange, vuetifyProps } =
  useVuetifyExtendedCell(
    useJsonFormsCell(props as RendererProps<ControlElement>),
    (v) => v ?? '',
    300,
  );
</script>
