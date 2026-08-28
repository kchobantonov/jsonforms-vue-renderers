<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <ClearableField
      :show="clearable && control.data !== '' && control.data != null"
      :disabled="isDisabled(control)"
      @clear="onChange(clearValue)"
    >
      <Input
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
        v-bind="shadcnProps('NumberInput')"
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
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import { determineClearValue, useShadcnControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import ClearableField from './ClearableField.vue';
import { inputId, isDisabled, numberValue } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue(undefined);
const {
  control,
  clearable,
  appliedOptions,
  shadcnProps,
  controlWrapper,
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useShadcnControl(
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
