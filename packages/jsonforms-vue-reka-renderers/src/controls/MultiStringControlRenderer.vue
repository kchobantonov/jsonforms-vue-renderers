<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <ClearableField
      :show="clearable && control.data !== '' && control.data != null"
      :disabled="isDisabled(control)"
      @clear="onChange(clearValue)"
    >
      <textarea
        :id="inputId(control)"
        :class="['jsonforms-reka-textarea', styles.control.input]"
        :disabled="isDisabled(control)"
        :readonly="control.readonly"
        :autofocus="appliedOptions.focus"
        :placeholder="appliedOptions.placeholder"
        :aria-invalid="!!control.errors"
        :value="control.data ?? ''"
        :maxlength="appliedOptions.restrict ? control.schema.maxLength : undefined"
        :rows="appliedOptions.rows ?? 3"
        v-bind="rekaProps('Textarea')"
        @input="onChange(($event.target as HTMLTextAreaElement).value)"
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
import { inputId, isDisabled } from './common';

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
  300,
);
</script>
