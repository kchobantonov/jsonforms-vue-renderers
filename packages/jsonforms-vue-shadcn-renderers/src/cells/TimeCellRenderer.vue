<template>
  <CellContent :errors="cell.errors">
    <TemporalPicker
      mode="time"
      :model-value="cell.data"
      :schema="cell.schema"
      :id="inputId(cell)"
      :path="cell.path"
      :input-props="shadcnProps('Input')"
      :display-format="displayFormat"
      :save-format="saveFormat"
      :formats="timeFormats"
      :placeholder="appliedOptions.placeholder"
      :disabled="isInputDisabled(cell)"
      :readonly="cell.readonly"
      :clearable="clearable"
      :invalid="!!cell.errors"
      :ampm="ampm"
      :views="appliedOptions.views"
      :autofocus="appliedOptions.focus"
      :show-actions="appliedOptions.showActions === true"
      :restrict="appliedOptions.restrict"
      :cancel-label="cancelLabel"
      :ok-label="okLabel"
      @update:model-value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </CellContent>
</template>
<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, useTranslator, type RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';
import TemporalPicker from '../components/TemporalPicker.vue';
import { determineClearValue, expandLocaleFormat } from '../util';
import { timeFormats } from '../controls/common';
import CellContent from './CellContent.vue';
import { inputId, isInputDisabled, useShadcnCell } from './common';
const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const t = useTranslator();
const { cell, appliedOptions, clearable, handleBlur, handleFocus, onChange, shadcnProps } =
  useShadcnCell(
    useJsonFormsCell(props as RendererProps<ControlElement>),
    (value) => value || clearValue,
  );
const saveFormat = computed(() => appliedOptions.value.timeSaveFormat ?? 'HH:mm:ssZ');
const displayFormat = computed(() => expandLocaleFormat(appliedOptions.value.timeFormat ?? 'LT'));
const ampm = computed(
  () =>
    appliedOptions.value.ampm === true ||
    displayFormat.value.includes('A') ||
    displayFormat.value.includes('a'),
);
const cancelLabel = computed(() => {
  const label = appliedOptions.value.cancelLabel ?? 'Cancel';
  return t.value(label, label);
});
const okLabel = computed(() => {
  const label = appliedOptions.value.okLabel ?? 'OK';
  return t.value(label, label);
});
</script>
