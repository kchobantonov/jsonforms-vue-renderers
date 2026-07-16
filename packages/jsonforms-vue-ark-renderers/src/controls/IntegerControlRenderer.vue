<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <NumberInputRoot
      :id="control.id"
      class="jsonforms-ark-number-input"
      :model-value="control.data === null || control.data === undefined ? '' : String(control.data)"
      :disabled="isDisabled(control)"
      :read-only="control.readonly"
      :invalid="!!control.errors"
      :required="control.required"
      :min="control.schema.minimum"
      :max="control.schema.maximum"
      :step="appliedOptions.step ?? 1"
      input-mode="numeric"
      v-bind="arkProps('NumberInputRoot')"
      @value-change="change"
    >
      <NumberInputControl class="jsonforms-ark-number-input-control">
        <NumberInputInput
          :id="inputId(control)"
          :class="styles.control.input"
          :autofocus="appliedOptions.focus"
          :placeholder="appliedOptions.placeholder"
          :aria-invalid="!!control.errors"
          v-bind="arkProps('NumberInputInput')"
          @focus="handleFocus"
          @blur="handleBlur"
        />
        <button
          v-if="clearable && control.data !== '' && control.data != null"
          class="jsonforms-ark-number-input-clear"
          type="button"
          aria-label="Clear value"
          title="Clear value"
          :disabled="isDisabled(control)"
          @click="onChange(clearValue)"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
        <div class="jsonforms-ark-number-input-triggers">
          <NumberInputIncrementTrigger
            class="jsonforms-ark-number-input-trigger"
            aria-label="Increment value"
            v-bind="arkProps('NumberInputIncrementTrigger')"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
              <path d="m7 14 5-5 5 5" />
            </svg>
          </NumberInputIncrementTrigger>
          <NumberInputDecrementTrigger
            class="jsonforms-ark-number-input-trigger"
            aria-label="Decrement value"
            v-bind="arkProps('NumberInputDecrementTrigger')"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
              <path d="m7 10 5 5 5-5" />
            </svg>
          </NumberInputDecrementTrigger>
        </div>
      </NumberInputControl>
    </NumberInputRoot>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import {
  NumberInputControl,
  NumberInputDecrementTrigger,
  NumberInputIncrementTrigger,
  NumberInputInput,
  NumberInputRoot,
  type NumberInputValueChangeDetails,
} from '@ark-ui/vue/number-input';
import { determineClearValue, useArkControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { inputId, isDisabled, numberValue } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue(undefined);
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
  (value) => {
    const next = numberValue(value, clearValue);
    return typeof next === 'number' ? Math.trunc(next) : next;
  },
  300,
);

const change = (details: NumberInputValueChangeDetails) => {
  onChange(details.value === '' ? clearValue : Math.trunc(details.valueAsNumber));
};
</script>
