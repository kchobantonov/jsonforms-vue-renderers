<template>
  <CellContent :errors="cell.errors">
    <DatePicker
      :id="inputId(cell)"
      :disabled="isInputDisabled(cell)"
      :model-value="pickerValue"
      :placeholder="appliedOptions.placeholder ?? dateTimeFormat"
      show-icon
      show-time
      fluid
      :show-seconds="useSeconds"
      :show-button-bar="clearable"
      :hour-format="ampm ? '12' : '24'"
      append-to="self"
      @update:model-value="onPickerChange"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </CellContent>
</template>
<script lang="ts">
import type { ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsCell,
  type RendererProps,
} from '@jsonforms/vue';
import { computed, defineComponent } from 'vue';
import DatePicker from 'primevue/datepicker';
import {
  determineClearValue,
  expandLocaleFormat,
  parseDateTime,
} from '../util';
import CellContent from './CellContent.vue';
import { inputId, isInputDisabled, usePrimeVueCell } from './common';
const formats = [
  'YYYY-MM-DDTHH:mm:ss.SSSZ',
  'YYYY-MM-DDTHH:mm:ss.SSS',
  'YYYY-MM-DDTHH:mm:ssZ',
  'YYYY-MM-DDTHH:mm:ss',
];
export default defineComponent({
  name: 'date-time-cell-renderer',
  components: { CellContent, DatePicker },
  props: rendererProps<ControlElement>(),
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue('');
    const binding = usePrimeVueCell(
      useJsonFormsCell(props),
      (value) => value || clearValue,
    );
    const dateTimeFormat = computed(
      () =>
        typeof binding.appliedOptions.value.dateTimeFormat === 'string'
          ? (expandLocaleFormat(
              binding.appliedOptions.value.dateTimeFormat,
            ) ?? binding.appliedOptions.value.dateTimeFormat)
          : (expandLocaleFormat('L LT') ?? 'YYYY-MM-DD HH:mm'),
    );
    const saveFormat = computed(
      () =>
        binding.appliedOptions.value.dateTimeSaveFormat ??
        'YYYY-MM-DDTHH:mm:ssZ',
    );
    const allFormats = computed(() => [
      saveFormat.value,
      dateTimeFormat.value,
      ...formats,
    ]);
    const pickerValue = computed(() =>
      parseDateTime(binding.cell.value.data, allFormats.value)?.toDate(),
    );
    const useSeconds = computed(() =>
      String(dateTimeFormat.value).includes('s'),
    );
    const ampm = computed(() => binding.appliedOptions.value.ampm === true);
    const onPickerChange = (value: any) => {
      const date = Array.isArray(value) ? value[0] : value;
      const parsed = parseDateTime(date, allFormats.value);
      binding.onChange(parsed ? parsed.format(saveFormat.value) : clearValue);
    };
    return {
      ...binding,
      ampm,
      dateTimeFormat,
      inputId,
      isInputDisabled,
      onPickerChange,
      pickerValue,
      useSeconds,
    };
  },
});
</script>
