<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <input
      :id="inputId(control)"
      :class="styles.control.input"
      :disabled="isDisabled(control)"
      :readonly="control.readonly"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :aria-invalid="!!control.errors"
      :value="control.data ?? ''"
      :maxlength="appliedOptions.restrict ? control.schema.maxLength : undefined"
      :list="control.id + '-anyof'"
      v-bind="shadcnProps('Input')"
      @input="onChange(($event.target as HTMLInputElement).value)"
      @focus="handleFocus"
      @blur="handleBlur"
    />
    <datalist :id="control.id + '-anyof'">
      <option v-for="value in options" :key="value" :value="value" />
    </datalist>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement, type JsonSchema } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';
import { determineClearValue, useShadcnControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { inputId, isDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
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
  (value) => value || clearValue,
  300,
);

const options = computed(() => {
  const schemas = control.value.schema.anyOf as JsonSchema[] | undefined;
  return (schemas ?? [])
    .flatMap((schema) => schema.enum ?? [])
    .filter((value): value is string => typeof value === 'string');
});
</script>
