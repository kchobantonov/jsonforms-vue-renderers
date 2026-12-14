<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <ClearableTextField :show="clearable && !control.readonly && !!value" @clear="clearText">
      <AutoComplete
        :id="inputId(control)"
        :aria-label="appliedOptions.hideLabel ? control.label : undefined"
        :class="styles.control.input"
        :disabled="isControlDisabled(control)"
        :readonly="control.readonly"
        :autofocus="appliedOptions.focus"
        :placeholder="appliedOptions.placeholder"
        :status="control.errors ? 'error' : undefined"
        :value="value"
        :options="options"
        v-bind="mergeProps(textInput, antdvProps('AutoComplete'))"
        :allow-clear="false"
        @update:value="commitSuggestion"
        @focus="handleFocus"
        @blur="handleBlur"
      />
    </ClearableTextField>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { stringEnumSuggestions, useTextInput } from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { AutoComplete } from 'ant-design-vue';
import { computed, mergeProps } from 'vue';
import { determineClearValue, useAntdvControl } from '../util';
import ClearableTextField from './ClearableTextField.vue';
import ControlWrapper from './ControlWrapper.vue';
import { inputId, isControlDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const {
  control,
  appliedOptions,
  antdvProps,
  clearable,
  controlWrapper,
  handleBlur,
  flushTextChange,
  pendingTextValue,
  handleFocus,
  onChange,
  styles,
} = useAntdvControl(
  useJsonFormsControl(props as RendererProps<ControlElement>),
  (value) => value || clearValue,
  300,
);
const options = computed(() =>
  (stringEnumSuggestions(control.value.schema) ?? []).map((value) => ({ value })),
);
const {
  value,
  events: textInput,
  commitText,
  clearText,
} = useTextInput(control, appliedOptions, flushTextChange, onChange, undefined, pendingTextValue);
function commitSuggestion(value: unknown) {
  if (typeof value === 'string') commitText(value);
  else onChange(value);
}
</script>
