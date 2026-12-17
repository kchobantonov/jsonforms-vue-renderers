<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <InputAdornmentFrame
      family="shadcn"
      :options="segments ? undefined : appliedOptions"
      :invalid="!!control.errors"
    >
      <PasswordField
        v-bind="{ ...passwordFieldAttributes(control, appliedOptions), ...textInput }"
        :value="value"
        :segments="segments"
        :clearable="clearable && !control.readonly"
        :action-appearance="actionAppearance"
        @change="commitCode"
        @clear="clearText()"
        @focus="handleFocus"
        @blur="handleBlur"
      >
        <template #default="{ input }">
          <Input
            :class="styles.control.input"
            :aria-invalid="!!control.errors"
            v-bind="{ ...shadcnProps('Input'), ...input }"
            @input="commitText(($event.target as HTMLInputElement).value)"
          />
        </template>
      </PasswordField>
    </InputAdornmentFrame>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { InputAdornmentFrame, PasswordField } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  passwordFieldAttributes,
  usePasswordInput,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { EyeIcon, EyeOffIcon, XIcon } from '@lucide/vue';
import { determineClearValue, useShadcnControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const actionAppearance = {
  button: Button,
  buttonProps: { variant: 'ghost', size: 'icon-xs' },
  icons: { clear: XIcon, show: EyeIcon, hide: EyeOffIcon },
};
const binding = useShadcnControl(
  useJsonFormsControl(props as RendererProps<ControlElement>),
  (value) => value || clearValue,
  300,
);
const {
  control,
  clearable,
  appliedOptions,
  shadcnProps,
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
