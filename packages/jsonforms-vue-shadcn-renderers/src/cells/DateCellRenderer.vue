<template>
  <CellContent :errors="cell.errors">
    <TemporalPicker
      mode="date"
      :model-value="cell.data"
      :schema="cell.schema"
      :calendar-bounds="calendarBounds"
      :id="inputId(cell)"
      :path="cell.path"
      :input-props="shadcnProps('Input')"
      :display-format="displayFormat"
      :views="appliedOptions.views"
      :save-format="saveFormat"
      :formats="dateFormats"
      :placeholder="appliedOptions.placeholder"
      :disabled="isInputDisabled(cell)"
      :readonly="cell.readonly"
      :clearable="clearable"
      :invalid="!!cell.errors"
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
import { useDatePickerBounds } from '@chobantonov/jsonforms-vue-renderer-common';
import TemporalPicker from '../components/TemporalPicker.vue';
import { determineClearValue, expandLocaleFormat } from '../util';
import { dateFormats } from '../controls/common';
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
const calendarBounds = useDatePickerBounds(cell, appliedOptions);
const saveFormat = computed(() => appliedOptions.value.dateSaveFormat ?? 'YYYY-MM-DD');
const displayFormat = computed(() => expandLocaleFormat(appliedOptions.value.dateFormat ?? 'L'));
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
