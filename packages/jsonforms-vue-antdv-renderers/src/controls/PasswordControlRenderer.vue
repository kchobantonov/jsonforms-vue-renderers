<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <InputAdornmentFrame
      family="antdv"
      :options="segments ? undefined : appliedOptions"
      :invalid="!!control.errors"
    >
      <PasswordField
        :id="inputId(control)"
        :path="control.path"
        :disabled="!control.enabled"
        :readonly="control.readonly"
        :autofocus="appliedOptions.focus"
        :placeholder="appliedOptions.placeholder"
        :aria-invalid="!!control.errors"
        :aria-label="appliedOptions.hideLabel ? control.label : undefined"
        :value="value"
        :segments="segments"
        :clearable="clearable && !control.readonly"
        :action-appearance="actionAppearance"
        actions-in-input
        v-bind="textInput"
        @change="commitCode"
        @clear="clearText()"
        @focus="handleFocus"
        @blur="handleBlur"
      >
        <template #default="{ input, actions }">
          <Input
            :class="styles.control.input"
            :status="control.errors ? 'error' : undefined"
            v-bind="{ ...antdvProps('InputPassword'), ...input }"
            :allow-clear="false"
            @update:value="commitText"
          >
            <template #suffix><PasswordActions v-bind="actions" /></template>
          </Input>
        </template>
      </PasswordField>
    </InputAdornmentFrame>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { CloseOutlined, EyeInvisibleOutlined, EyeOutlined } from '@ant-design/icons-vue';
import {
  InputAdornmentFrame,
  PasswordActions,
  PasswordField,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { usePasswordInput } from '@chobantonov/jsonforms-vue-renderer-common';
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { Button, Input } from 'ant-design-vue';
import { determineClearValue, useAntdvControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { inputId } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const actionAppearance = {
  button: Button,
  buttonProps: { type: 'text', size: 'small', shape: 'circle' },
  icons: { clear: CloseOutlined, show: EyeOutlined, hide: EyeInvisibleOutlined },
};
const binding = useAntdvControl(
  useJsonFormsControl(props as RendererProps<ControlElement>),
  (value) => value || clearValue,
  300,
);
const {
  control,
  appliedOptions,
  antdvProps,
  clearable,
  controlWrapper,
  handleBlur,
  handleFocus,
  styles,
} = binding;
const {
  value,
  events: textInput,
  commitText,
  clearText,
  segments,
  commitCode,
} = usePasswordInput(binding);
</script>
