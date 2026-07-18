<template>
  <CellContent :errors="cell.errors">
    <TemporalPicker
      mode="date-time"
      :model-value="cell.data"
      :schema="cell.schema"
      :id="inputId(cell)"
      :display-format="displayFormat"
      :save-format="saveFormat"
      :formats="dateTimeFormats"
      :disabled="isInputDisabled(cell)"
      :readonly="cell.readonly"
      :clearable="clearable"
      :invalid="!!cell.errors"
      :ampm="ampm"
      :use-seconds="useSeconds"
      @update:model-value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </CellContent>
</template>
<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';
import TemporalPicker from '../components/TemporalPicker.vue';
import { determineClearValue, expandLocaleFormat } from '../util';
import { dateTimeFormats } from '../controls/common';
import CellContent from './CellContent.vue';
import { inputId, isInputDisabled, useShadcnCell } from './common';
const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const { cell, appliedOptions, clearable, handleBlur, handleFocus, onChange } = useShadcnCell(
  useJsonFormsCell(props as RendererProps<ControlElement>),
  (value) => value || clearValue,
);
const saveFormat = computed(
  () => appliedOptions.value.dateTimeSaveFormat ?? 'YYYY-MM-DDTHH:mm:ssZ',
);
const displayFormat = computed(() =>
  expandLocaleFormat(appliedOptions.value.dateTimeFormat ?? 'L LT'),
);
const ampm = computed(
  () =>
    appliedOptions.value.ampm === true ||
    displayFormat.value.includes('A') ||
    displayFormat.value.includes('a'),
);
const useSeconds = computed(() => displayFormat.value.includes('s'));
</script>
