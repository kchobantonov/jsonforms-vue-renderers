<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <input
      :id="inputId(control)"
      type="datetime-local"
      :class="styles.control.input"
      :disabled="isDisabled(control)"
      :readonly="control.readonly"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :aria-invalid="!!control.errors"
      :value="dateInputValue(control.data, 'YYYY-MM-DDTHH:mm:ss', saveFormat, dateTimeFormats)"
      v-bind="shadcnProps('Input')"
      @input="onChange(dateOutputValue(($event.target as HTMLInputElement).value, saveFormat))"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';
import { determineClearValue, useShadcnControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import {
  dateInputValue,
  dateOutputValue,
  dateTimeFormats,
  inputId,
  isDisabled,
} from './common';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  appliedOptions,
  shadcnProps,
  controlWrapper,
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useShadcnControl(
  useJsonFormsControl(props as RendererProps<ControlElement>),
  (value) => value || determineClearValue(''),
);
const saveFormat = computed(() => appliedOptions.value.dateTimeSaveFormat ?? 'YYYY-MM-DDTHH:mm:ss');
</script>
