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
          :rows="rows"
          v-bind="mergeProps(textInput, antdvProps('TextArea'))"
          :disabled="isControlDisabled(control)"
          :aria-required="control.required || undefined"
          :readonly="control.readonly"
          :autofocus="appliedOptions.focus"
          :placeholder="appliedOptions.placeholder"
          :status="control.errors ? 'error' : undefined"
          :value="value"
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
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { Input } from 'ant-design-vue';
import { computed, mergeProps } from 'vue';
import { determineClearValue, useAntdvTextControl } from '../util';
import ClearableTextField from './ClearableTextField.vue';
import ControlWrapper from './ControlWrapper.vue';
import { inputId, isControlDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const TextArea = Input.TextArea;
const {
  control,
  clearable,
  appliedOptions,
  antdvProps,
  controlWrapper,
  handleBlur,
  handleFocus,
  styles,
  text: { value, events: textInput, commitText, clearText },
} = useAntdvTextControl(
  useJsonFormsControl(props as RendererProps<ControlElement>),
  determineClearValue(''),
  { nativeProps: ({ antdvProps }) => antdvProps('TextArea') },
);
const rows = computed(() =>
  appliedOptions.value.trim && control.value.schema.maxLength !== undefined
    ? control.value.schema.maxLength
    : 3,
);
</script>
