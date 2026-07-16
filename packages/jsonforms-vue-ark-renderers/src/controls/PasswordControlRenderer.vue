<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <PasswordInputRoot
      :id="control.id"
      :disabled="isDisabled(control)"
      :read-only="control.readonly"
      :invalid="!!control.errors"
      :required="control.required"
      v-bind="arkProps('PasswordInputRoot')"
    >
      <PasswordInputControl class="jsonforms-ark-password-control">
        <PasswordInputInput
          :id="inputId(control)"
          :class="styles.control.input"
          :autofocus="appliedOptions.focus"
          :placeholder="appliedOptions.placeholder"
          :aria-invalid="!!control.errors"
          :value="control.data ?? ''"
          :maxlength="appliedOptions.restrict ? control.schema.maxLength : undefined"
          v-bind="arkProps('PasswordInputInput')"
          @input="onChange(($event.target as HTMLInputElement).value)"
          @focus="handleFocus"
          @blur="handleBlur"
        />
        <button
          v-if="clearable && control.data !== '' && control.data != null"
          class="jsonforms-ark-password-clear"
          type="button"
          aria-label="Clear password"
          title="Clear password"
          :disabled="isDisabled(control)"
          @click="onChange(clearValue)"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
        <PasswordInputVisibilityTrigger
          class="jsonforms-ark-password-visibility"
          aria-label="Toggle password visibility"
          title="Toggle password visibility"
          v-bind="arkProps('PasswordInputVisibilityTrigger')"
        >
          <PasswordInputIndicator>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
              <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
              <circle cx="12" cy="12" r="2.5" />
            </svg>
            <template #fallback>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                <path
                  d="m3 3 18 18M10.6 6.2A11 11 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-2.1 2.8M6.2 6.2C3.5 8 2 12 2 12s3.5 6 10 6c1.3 0 2.5-.2 3.5-.6"
                />
              </svg>
            </template>
          </PasswordInputIndicator>
        </PasswordInputVisibilityTrigger>
      </PasswordInputControl>
    </PasswordInputRoot>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import {
  PasswordInputControl,
  PasswordInputIndicator,
  PasswordInputInput,
  PasswordInputRoot,
  PasswordInputVisibilityTrigger,
} from '@ark-ui/vue/password-input';
import { determineClearValue, useArkControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { inputId, isDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const {
  control,
  clearable,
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
