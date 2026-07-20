<template>
  <CellContent :errors="cell.errors">
    <TemporalPicker
      mode="date-time"
      :model-value="cell.data"
      :schema="cell.schema"
      :id="inputId(cell)"
      :input-props="shadcnProps('Input')"
      :display-format="displayFormat"
      :save-format="saveFormat"
      :formats="dateTimeFormats"
      :placeholder="appliedOptions.placeholder"
      :disabled="isInputDisabled(cell)"
      :readonly="cell.readonly"
      :clearable="clearable"
      :invalid="!!cell.errors"
      :ampm="ampm"
      :use-seconds="useSeconds"
      :autofocus="appliedOptions.focus"
      :locale="locale"
      :show-actions="appliedOptions.showActions === true"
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
import {
  rendererProps,
  useJsonForms,
  useJsonFormsCell,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import { computed } from 'vue';
import TemporalPicker from '../components/TemporalPicker.vue';
import { determineClearValue, expandLocaleFormat } from '../util';
import { dateTimeFormats } from '../controls/common';
import CellContent from './CellContent.vue';
import { inputId, isInputDisabled, useShadcnCell } from './common';
const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const jsonforms = useJsonForms();
const t = useTranslator();
const { cell, appliedOptions, clearable, handleBlur, handleFocus, onChange, shadcnProps } =
  useShadcnCell(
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
const locale = computed(() => jsonforms.i18n?.locale ?? 'en-US');
const cancelLabel = computed(() => {
  const label = appliedOptions.value.cancelLabel ?? 'Cancel';
  return t.value(label, label);
});
const okLabel = computed(() => {
  const label = appliedOptions.value.okLabel ?? 'OK';
  return t.value(label, label);
});
</script>
