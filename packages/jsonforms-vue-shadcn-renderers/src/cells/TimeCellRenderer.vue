<template>
  <CellContent :errors="cell.errors">
    <TemporalPicker
      mode="time"
      :model-value="cell.data"
      :schema="cell.schema"
      :id="inputId(cell)"
      :display-format="displayFormat"
      :save-format="saveFormat"
      :formats="timeFormats"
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
import { timeFormats } from '../controls/common';
import CellContent from './CellContent.vue';
import { inputId, isInputDisabled, useShadcnCell } from './common';
const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const { cell, appliedOptions, clearable, handleBlur, handleFocus, onChange } = useShadcnCell(
  useJsonFormsCell(props as RendererProps<ControlElement>),
  (value) => value || clearValue,
);
const saveFormat = computed(() => appliedOptions.value.timeSaveFormat ?? 'HH:mm:ssZ');
const displayFormat = computed(() =>
  expandLocaleFormat(appliedOptions.value.timeFormat ?? 'LT'),
);
const ampm = computed(
  () =>
    appliedOptions.value.ampm === true ||
    displayFormat.value.includes('A') ||
    displayFormat.value.includes('a'),
);
const useSeconds = computed(() => displayFormat.value.includes('s'));
</script>
