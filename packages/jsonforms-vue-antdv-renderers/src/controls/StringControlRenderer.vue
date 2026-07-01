<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <AutoComplete
      v-if="suggestions"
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
      @focus="focusAutoComplete"
      @blur="handleBlur"
      @search="updateOptions"
    />
    <Input
      v-else
      :id="inputId(control)"
      :class="styles.control.input"
      :disabled="isInputDisabled(control)"
      :readonly="control.readonly"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :status="control.errors ? 'error' : undefined"
      :value="control.data ?? ''"
      :maxlength="appliedOptions.restrict ? control.schema.maxLength : undefined"
      :allow-clear="clearable"
      v-bind="antdvProps('Input')"
      @update:value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { AutoComplete, Input } from 'ant-design-vue';
import every from 'lodash/every';
import isArray from 'lodash/isArray';
import isString from 'lodash/isString';
import { computed, ref } from 'vue';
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

const suggestions = computed(() => {
  const values = control.value.uischema.options?.suggestion;
  return isArray(values) && every(values, isString) ? values : undefined;
});
const options = ref<{ value: string }[]>([]);
const updateOptions = (query = '') => {
  const source = suggestions.value ?? [];
  options.value = source
    .filter((value) => value.toLowerCase().includes(query.toLowerCase()))
    .map((value) => ({ value }));
};
const focusAutoComplete = (event: FocusEvent) => {
  handleFocus();
  updateOptions();
  const onFocus = antdvProps('AutoComplete').onFocus;
  if (typeof onFocus === 'function') {
    onFocus(event);
  }
};
</script>
