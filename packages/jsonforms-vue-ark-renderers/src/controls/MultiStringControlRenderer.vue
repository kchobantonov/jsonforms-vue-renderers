<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <FieldTextarea
      :id="inputId(control)"
      :class="['jsonforms-ark-textarea', styles.control.input]"
      :disabled="isDisabled(control)"
      :readonly="control.readonly"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :aria-invalid="!!control.errors"
      :value="control.data ?? ''"
      :maxlength="appliedOptions.restrict ? control.schema.maxLength : undefined"
      :rows="appliedOptions.rows ?? 3"
      v-bind="arkProps('FieldTextarea')"
      @input="onChange(($event.target as HTMLTextAreaElement).value)"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { FieldTextarea } from '@ark-ui/vue/field';
import { determineClearValue, useArkControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { inputId, isDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const {
  control,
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
  300,
);
</script>
