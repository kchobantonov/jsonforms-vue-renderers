<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <ArkDatePicker
      :id="inputId(control)"
      :model-value="dateInputValue(control.data, 'YYYY-MM-DD', saveFormat, dateFormats)"
      :input-class="styles.control.input"
      :disabled="isDisabled(control)"
      :read-only="control.readonly"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :invalid="!!control.errors"
      :required="control.required"
      :clearable="clearable"
      :ark-props="arkProps"
      @change="onChange(dateOutputValue($event, saveFormat))"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';
import { determineClearValue, useArkControl } from '../util';
import ArkDatePicker from './ArkDatePicker.vue';
import ControlWrapper from './ControlWrapper.vue';
import { dateInputValue, dateOutputValue, dateFormats, inputId, isDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const {
  control,
  clearable,
  appliedOptions,
  arkProps,
  controlWrapper,
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useArkControl(
  useJsonFormsControl(props as RendererProps<ControlElement>),
  (value) => value || clearValue,
);
const saveFormat = computed(() => appliedOptions.value.dateSaveFormat ?? 'YYYY-MM-DD');
</script>
