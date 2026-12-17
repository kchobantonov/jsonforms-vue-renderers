<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <ClearableTextField :show="clearable && !control.readonly && !!value" @clear="clearText">
      <AutoComplete
        :id="inputId(control)"
        :aria-label="appliedOptions.hideLabel ? control.label : undefined"
        :class="styles.control.input"
        :options="options"
        v-bind="mergeProps(textInput, antdvProps('AutoComplete'))"
        :disabled="isControlDisabled(control) || control.readonly"
        :readonly="control.readonly"
        :autofocus="appliedOptions.focus"
        :placeholder="appliedOptions.placeholder"
        :status="control.errors ? 'error' : undefined"
        :value="value"
        :allow-clear="false"
        @update:value="commitSuggestion"
        @focus="handleFocus"
        @blur="handleBlur"
      >
        <Input
          :bordered="false"
          :aria-required="control.required || undefined"
          :aria-label="appliedOptions.hideLabel ? control.label : undefined"
        />
      </AutoComplete>
    </ClearableTextField>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { stringEnumSuggestions } from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { AutoComplete, Input } from 'ant-design-vue';
import { computed, mergeProps } from 'vue';
import { determineClearValue, useAntdvTextControl } from '../util';
import ClearableTextField from './ClearableTextField.vue';
import ControlWrapper from './ControlWrapper.vue';
import { inputId, isControlDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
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
  text: { value, events: textInput, commitText, clearText },
} = useAntdvTextControl(
  useJsonFormsControl(props as RendererProps<ControlElement>),
  determineClearValue(''),
  { nativeProps: ({ antdvProps }) => antdvProps('AutoComplete') },
);
const options = computed(() =>
  (stringEnumSuggestions(control.value.schema, control.value.rootSchema) ?? []).map((value) => ({
    value,
  })),
);
function commitSuggestion(value: unknown) {
  if (typeof value === 'string') commitText(value);
  else onChange(value);
}
</script>
