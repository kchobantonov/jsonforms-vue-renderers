<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <ClearableField
      trailing
      :show="clearable && control.data !== '' && control.data != null"
      :disabled="isDisabled(control)"
      @clear="onChange(clearValue)"
    >
      <RekaDatePicker
        :id="inputId(control)"
        :model-value="calendarValue"
        :disabled="isDisabled(control)"
        :readonly="control.readonly"
        :required="control.required"
        :invalid="!!control.errors"
        :hour-cycle="hourCycle"
        :root-props="rekaProps('DatePickerRoot')"
        include-time
        calendar-label="Choose date and time"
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
import {
  dateTimeFormats,
  dateValueOutput,
  inputId,
  isDisabled,
  toCalendarDateTime,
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
const saveFormat = computed(() => appliedOptions.value.dateTimeSaveFormat ?? 'YYYY-MM-DDTHH:mm:ss');
const calendarValue = computed(() =>
  toCalendarDateTime(control.value.data, saveFormat.value, dateTimeFormats),
);
const hourCycle = computed<12 | 24 | undefined>(() =>
  appliedOptions.value.ampm === true ? 12 : appliedOptions.value.ampm === false ? 24 : undefined,
);
</script>
