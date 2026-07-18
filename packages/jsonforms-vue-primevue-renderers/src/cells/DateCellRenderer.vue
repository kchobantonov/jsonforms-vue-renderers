<template>
  <CellContent :errors="cell.errors">
    <DatePicker
      :id="inputId(cell)"
      :disabled="isInputDisabled(cell)"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder ?? primeDateFormat"
      :model-value="pickerValue"
      showIcon
      fluid
      :icon="pickerIcon"
      :dateFormat="primeDateFormat"
      :showButtonBar="clearable"
      :showOnFocus="false"
      append-to="self"
      v-bind="primevueProps('DatePicker')"
      @update:model-value="onPickerChange"
      @focus="handleFocus"
      @blur="handleBlur"
      @clear-click="onClearClick"
    />
  </CellContent>
</template>

<script lang="ts">
import { type ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsCell,
  type RendererProps,
} from '@jsonforms/vue';
import { computed, defineComponent } from 'vue';
import DatePicker from 'primevue/datepicker';
import CellContent from './CellContent.vue';
import {
  convertDayjsToPrimeDateFormat,
  determineClearValue,
  expandLocaleFormat,
  parseDateTime,
} from '../util';
import { inputId, isInputDisabled, usePrimeVueCell } from './common';

const JSON_SCHEMA_DATE_FORMATS = ['YYYY-MM-DD'];

export default defineComponent({
  name: 'date-cell-renderer',
  components: { CellContent, DatePicker },
  props: { ...rendererProps<ControlElement>() },
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue('');
    const control = usePrimeVueCell(
      useJsonFormsCell(props),
      (value) => value || clearValue,
    );

    const dateFormat = computed<string>(() =>
      typeof control.appliedOptions.value.dateFormat === 'string'
        ? (expandLocaleFormat(control.appliedOptions.value.dateFormat) ??
          control.appliedOptions.value.dateFormat)
        : (expandLocaleFormat('L') ?? 'mm/dd/yy'),
    );
    const primeDateFormat = computed<string>(() =>
      convertDayjsToPrimeDateFormat(dateFormat.value),
    );
    const dateSaveFormat = computed<string>(() =>
      typeof control.appliedOptions.value.dateSaveFormat === 'string'
        ? control.appliedOptions.value.dateSaveFormat
        : 'YYYY-MM-DD',
    );
    const formats = computed(() => [
      dateSaveFormat.value,
      dateFormat.value,
      ...JSON_SCHEMA_DATE_FORMATS,
    ]);
    const pickerValue = computed<Date | undefined>(() => {
      const date = parseDateTime(control.cell.value.data, formats.value);
      return date ? date.toDate() : undefined;
    });
    const pickerIcon = computed(() =>
      typeof control.appliedOptions.value.pickerIcon === 'string'
        ? control.appliedOptions.value.pickerIcon
        : 'pi pi-calendar',
    );
    const onPickerChange = (
      value: Date | Date[] | (Date | null)[] | null | undefined,
    ) => {
      const date = Array.isArray(value) ? value[0] : value;
      const parsed = parseDateTime(date, formats.value);
      control.onChange(parsed ? parsed.format(dateSaveFormat.value) : null);
    };
    const onClearClick = () => {
      control.onChange(null);
    };

    return {
      ...control,
      inputId,
      isInputDisabled,
      onClearClick,
      onPickerChange,
      pickerIcon,
      pickerValue,
      primeDateFormat,
    };
  },
});
</script>
