<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <ClearableField
      trailing
      :show="clearable && control.data !== '' && control.data != null"
      :disabled="isDisabled(control)"
      @clear="onChange(clearValue)"
    >
      <FieldInput
        :id="inputId(control)"
        type="time"
        :class="styles.control.input"
        :disabled="isDisabled(control)"
        :readonly="control.readonly"
        :autofocus="appliedOptions.focus"
        :placeholder="appliedOptions.placeholder"
        :aria-invalid="!!control.errors"
        :value="dateInputValue(control.data, 'HH:mm:ss', saveFormat, timeFormats)"
        v-bind="arkProps('FieldInput')"
        @input="onChange(dateOutputValue(($event.target as HTMLInputElement).value, saveFormat))"
        @focus="handleFocus"
        @blur="handleBlur"
      />
    </ClearableField>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { FieldInput } from '@ark-ui/vue/field';
import { computed } from 'vue';
import { determineClearValue, useArkControl } from '../util';
import ClearableField from './ClearableField.vue';
import ControlWrapper from './ControlWrapper.vue';
import { dateInputValue, dateOutputValue, timeFormats, inputId, isDisabled } from './common';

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
const saveFormat = computed(() => appliedOptions.value.timeSaveFormat ?? 'HH:mm:ss');
</script>
