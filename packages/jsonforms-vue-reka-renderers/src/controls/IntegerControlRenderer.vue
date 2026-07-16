<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <ClearableField
      number
      :show="clearable && control.data !== '' && control.data != null"
      :disabled="isDisabled(control)"
      @clear="onChange(clearValue)"
    >
      <input
        :id="inputId(control)"
        type="number"
        :class="styles.control.input"
        :disabled="isDisabled(control)"
        :readonly="control.readonly"
        :autofocus="appliedOptions.focus"
        :placeholder="appliedOptions.placeholder"
        :aria-invalid="!!control.errors"
        :value="control.data ?? ''"
        :min="control.schema.minimum"
        :max="control.schema.maximum"
        :step="appliedOptions.step ?? 1"
        v-bind="rekaProps('NumberInput')"
        @input="change(($event.target as HTMLInputElement).value)"
        @focus="handleFocus"
        @blur="handleBlur"
      />
    </ClearableField>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { determineClearValue, useRekaControl } from '../util';
import ClearableField from './ClearableField.vue';
import ControlWrapper from './ControlWrapper.vue';
import { inputId, isDisabled, numberValue } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue(undefined);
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
  (value) => {
    const next = numberValue(value, clearValue);
    return typeof next === 'number' ? Math.trunc(next) : next;
  },
  300,
);

const change = (value: string) => {
  onChange(value === '' ? clearValue : Math.trunc(Number(value)));
};
</script>
