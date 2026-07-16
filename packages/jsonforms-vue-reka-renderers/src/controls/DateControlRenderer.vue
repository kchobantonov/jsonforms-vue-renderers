<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <ClearableField
      trailing
      :show="clearable && control.data !== '' && control.data != null"
      :disabled="isDisabled(control)"
      @clear="onChange(clearValue)"
    >
      <RekaMonthPicker
        v-if="monthAndYearOnly"
        :id="inputId(control)"
        :model-value="calendarValue"
        :display-value="monthDisplayValue"
        :placeholder="appliedOptions.placeholder"
        :disabled="isDisabled(control)"
        :readonly="control.readonly"
        :invalid="!!control.errors"
        :root-props="rekaProps('MonthPickerRoot')"
        @update:model-value="onChange(dateValueOutput($event, saveFormat))"
        @focus="handleFocus"
        @blur="handleBlur"
      />
      <RekaDatePicker
        v-else
        :id="inputId(control)"
        :model-value="calendarValue"
        :disabled="isDisabled(control)"
        :readonly="control.readonly"
        :required="control.required"
        :invalid="!!control.errors"
        :root-props="rekaProps('DatePickerRoot')"
        @update:model-value="onChange(dateValueOutput($event, saveFormat))"
        @focus="handleFocus"
        @blur="handleBlur"
      />
    </ClearableField>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';
import { determineClearValue, useRekaControl } from '../util';
import ClearableField from './ClearableField.vue';
import ControlWrapper from './ControlWrapper.vue';
import RekaDatePicker from './RekaDatePicker.vue';
import RekaMonthPicker from './RekaMonthPicker.vue';
import {
  dateFormats,
  dateInputValue,
  dateValueOutput,
  inputId,
  isDisabled,
  toCalendarDate,
} from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const {
  control,
  clearable,
  appliedOptions,
  rekaProps,
  controlWrapper,
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useRekaControl(
  useJsonFormsControl(props as RendererProps<ControlElement>),
  (value) => value || clearValue,
);
const saveFormat = computed(() => appliedOptions.value.dateSaveFormat ?? 'YYYY-MM-DD');
const calendarValue = computed(() =>
  toCalendarDate(control.value.data, saveFormat.value, dateFormats),
);
const monthAndYearOnly = computed(() => {
  const views = appliedOptions.value.views;
  return Array.isArray(views) && views.includes('month') && !views.includes('day');
});
const monthDisplayValue = computed(() =>
  dateInputValue(
    control.value.data,
    appliedOptions.value.dateFormat ?? 'YYYY-MM',
    saveFormat.value,
    dateFormats,
  ),
);
</script>
