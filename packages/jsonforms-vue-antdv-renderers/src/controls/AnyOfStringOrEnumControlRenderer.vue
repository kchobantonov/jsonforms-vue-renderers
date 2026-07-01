<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <AutoComplete
      :id="inputId(control)"
      :class="styles.control.input"
      :disabled="isInputDisabled(control)"
      :readonly="control.readonly"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :status="control.errors ? 'error' : undefined"
      :value="control.data ?? ''"
      :maxlength="appliedOptions.restrict ? control.schema.maxLength : undefined"
      :options="options"
      :allow-clear="clearable"
      v-bind="antdvProps('AutoComplete')"
      @update:value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement, type JsonSchema } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { AutoComplete } from 'ant-design-vue';
import { computed } from 'vue';
import { determineClearValue, useAntdvControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { inputId, isInputDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const {
  control,
  appliedOptions,
  antdvProps,
  clearable,
  controlWrapper,
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useAntdvControl(
  useJsonFormsControl(props as RendererProps<ControlElement>),
  (value) => value || clearValue,
  300,
);
const options = computed(() => {
  const schemas = control.value.schema.anyOf as JsonSchema[] | undefined;
  return (schemas ?? [])
    .flatMap((schema) => schema.enum ?? [])
    .filter((value): value is string => typeof value === 'string')
    .map((value) => ({ value }));
});
</script>
