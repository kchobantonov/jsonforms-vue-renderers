<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <InputAdornmentFrame family="antdv" :options="appliedOptions" :invalid="!!control.errors">
      <ClearableTextField
        :show="clearable && !control.readonly && !!value"
        multiline
        @clear="clearText"
      >
        <TextArea
          :id="inputId(control)"
          :aria-label="appliedOptions.hideLabel ? control.label : undefined"
          :class="styles.control.input"
          :disabled="isControlDisabled(control)"
          :readonly="control.readonly"
          :autofocus="appliedOptions.focus"
          :placeholder="appliedOptions.placeholder"
          :status="control.errors ? 'error' : undefined"
          :value="value"
          :rows="rows"
          v-bind="mergeProps(textInput, antdvProps('TextArea'))"
          :allow-clear="false"
          @update:value="commitText"
          @focus="handleFocus"
          @blur="handleBlur"
        />
      </ClearableTextField>
    </InputAdornmentFrame>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { InputAdornmentFrame } from '@chobantonov/jsonforms-vue-extended-renderers';
import { useTextInput } from '@chobantonov/jsonforms-vue-renderer-common';
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { Input } from 'ant-design-vue';
import { computed, mergeProps } from 'vue';
import { determineClearValue, useAntdvControl } from '../util';
import ClearableTextField from './ClearableTextField.vue';
import ControlWrapper from './ControlWrapper.vue';
import { inputId, isControlDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const TextArea = Input.TextArea;
const clearValue = determineClearValue('');
const {
  control,
  clearable,
  appliedOptions,
  antdvProps,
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
const rows = computed(() =>
  appliedOptions.value.trim && control.value.schema.maxLength !== undefined
    ? control.value.schema.maxLength
    : 3,
);
const {
  value,
  clearText,
  commitText,
  events: textInput,
} = useTextInput(control, appliedOptions, flushTextChange, onChange, undefined, pendingTextValue);
</script>
