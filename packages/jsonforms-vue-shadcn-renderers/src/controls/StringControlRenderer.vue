<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <InputAdornmentFrame family="shadcn" :options="appliedOptions" :invalid="!!control.errors">
      <ClearableField :show="clearable && !isDisabled(control) && !!value" @clear="clearText">
        <Input
          :id="inputId(control)"
          :aria-label="appliedOptions.hideLabel ? control.label : undefined"
          :class="styles.control.input"
          :disabled="!control.enabled"
          :readonly="control.readonly"
          :autofocus="appliedOptions.focus"
          :placeholder="appliedOptions.placeholder ?? maskFormat?.placeholder"
          :aria-invalid="!!control.errors"
          :value="value"
          :list="suggestions && !maskFormat ? control.id + '-suggestions' : undefined"
          v-bind="mergeProps(textInput, shadcnProps('Input'))"
          @input="commitText(($event.target as HTMLInputElement).value)"
          @focus="handleFocus"
          @blur="handleBlur"
        />
      </ClearableField>
    </InputAdornmentFrame>
    <datalist v-if="suggestions && !maskFormat" :id="control.id + '-suggestions'">
      <option v-for="value in suggestions" :key="value" :value="value" />
    </datalist>
    <p v-if="maskFormat?.invalid" role="alert">
      {{ t('mask.invalidToken', 'Invalid mask token pattern.') }}
    </p>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { InputAdornmentFrame } from '@chobantonov/jsonforms-vue-extended-renderers';
import { createMaskFormat, useTextInput } from '@chobantonov/jsonforms-vue-renderer-common';
import { type ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsControl,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import every from 'lodash/every';
import isArray from 'lodash/isArray';
import isString from 'lodash/isString';
import { computed, mergeProps } from 'vue';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import { determineClearValue, useShadcnControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import ClearableField from './ClearableField.vue';
import { inputId, isDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const {
  control,
  clearable,
  appliedOptions,
  shadcnProps,
  controlWrapper,
  handleBlur,
  flushTextChange,
  pendingTextValue,
  handleFocus,
  onChange,
  styles,
} = useShadcnControl(
  useJsonFormsControl(props as RendererProps<ControlElement>),
  (value) => value || clearValue,
  300,
);

const suggestions = computed(() => {
  const values = control.value.uischema.options?.suggestion;
  return isArray(values) && every(values, isString) ? values : undefined;
});
const t = useTranslator();
const maskFormat = computed(() => createMaskFormat(appliedOptions.value));
const {
  value,
  events: textInput,
  commitText,
  clearText,
} = useTextInput(control, appliedOptions, flushTextChange, onChange, maskFormat, pendingTextValue);
</script>
