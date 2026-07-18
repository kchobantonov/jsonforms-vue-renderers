<template>
  <CellContent :errors="cell.errors">
    <DatePicker
      :id="inputId(cell)"
      :disabled="isInputDisabled(cell)"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder ?? timeFormat"
      :model-value="pickerValue"
      showIcon
      fluid
      :icon="pickerIcon"
      :timeOnly="true"
      :stepMinute="1"
      :stepSecond="useSeconds ? 1 : undefined"
      :showSeconds="useSeconds"
      :hourFormat="ampm ? '12' : '24'"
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
import { determineClearValue, parseDateTime } from '../util';
import { inputId, isInputDisabled, usePrimeVueCell } from './common';

const JSON_SCHEMA_TIME_FORMATS = [
  'HH:mm:ss.SSSZ',
  'HH:mm:ss.SSS',
  'HH:mm:ssZ',
  'HH:mm:ss',
];

export default defineComponent({
  name: 'time-cell-renderer',
  components: { CellContent, DatePicker },
  props: { ...rendererProps<ControlElement>() },
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue('');
    const control = usePrimeVueCell(
      useJsonFormsCell(props),
      (value) => value || clearValue,
    );

    const ampm = computed(() => control.appliedOptions.value.ampm === true);
    const timeFormat = computed(() =>
      typeof control.appliedOptions.value.timeFormat === 'string'
        ? control.appliedOptions.value.timeFormat
        : 'HH:mm',
    );
    const useSeconds = computed(() => timeFormat.value.includes('s'));
    const timeSaveFormat = computed(() =>
      typeof control.appliedOptions.value.timeSaveFormat === 'string'
        ? control.appliedOptions.value.timeSaveFormat
        : 'HH:mm:ssZ',
    );
    const formats = computed(() => [
      timeSaveFormat.value,
      timeFormat.value,
      ...JSON_SCHEMA_TIME_FORMATS,
    ]);
    const pickerValue = computed<Date | undefined>(() => {
      const date = parseDateTime(control.cell.value.data, formats.value);
      return date ? date.toDate() : undefined;
    });
    const pickerIcon = computed(
      () => control.appliedOptions.value.pickerIcon || 'pi pi-clock',
    );
    const onPickerChange = (
      value: Date | Date[] | (Date | null)[] | null | undefined,
    ) => {
      const date = Array.isArray(value) ? value[0] : value;
      const parsed = parseDateTime(date, formats.value);
      control.onChange(parsed ? parsed.format(timeSaveFormat.value) : null);
    };
    const onClearClick = () => {
      control.onChange(null);
    };

    return {
      ...control,
      ampm,
      inputId,
      isInputDisabled,
      onClearClick,
      onPickerChange,
      pickerIcon,
      pickerValue,
      timeFormat,
      useSeconds,
    };
  },
});
</script>
