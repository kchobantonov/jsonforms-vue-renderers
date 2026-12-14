<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <InputAdornmentFrame family="antdv" :options="appliedOptions" :invalid="!!control.errors">
      <ClearableTextField :show="clearable && !control.readonly && !!value" @clear="clearText">
        <AutoComplete
          v-if="suggestions && !maskFormat"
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
          @focus="focusAutoComplete"
          @blur="handleBlur"
          @search="updateOptions"
        />
        <Input
          v-else
          :id="inputId(control)"
          :aria-label="appliedOptions.hideLabel ? control.label : undefined"
          :class="styles.control.input"
          :disabled="isControlDisabled(control)"
          :readonly="control.readonly"
          :autofocus="appliedOptions.focus"
          :placeholder="appliedOptions.placeholder ?? maskFormat?.placeholder"
          :status="control.errors ? 'error' : undefined"
          :value="value"
          v-bind="mergeProps(textInput, antdvProps('Input'))"
          :allow-clear="false"
          @update:value="updateText"
          @focus="handleFocus"
          @blur="handleBlur"
        />
      </ClearableTextField>
    </InputAdornmentFrame>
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
import { AutoComplete, Input } from 'ant-design-vue';
import every from 'lodash/every';
import isArray from 'lodash/isArray';
import isString from 'lodash/isString';
import { computed, mergeProps, nextTick, onBeforeUnmount, ref } from 'vue';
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
const t = useTranslator();
const maskFormat = computed(() => createMaskFormat(appliedOptions.value));
const {
  value,
  events: textInput,
  commitText,
  clearText,
} = useTextInput(control, appliedOptions, flushTextChange, onChange, maskFormat, pendingTextValue);
let unmounting = false;
onBeforeUnmount(() => {
  unmounting = true;
});

function updateText(value: string) {
  if (value) {
    commitText(value);
    return;
  }
  // Let the controlled Ant Design input finish its event before clearing can remove the editor.
  const { path, data } = control.value;
  void nextTick(() => {
    if (!unmounting && control.value.path === path && Object.is(control.value.data, data)) {
      commitText(value);
    }
  });
}

function commitSuggestion(value: unknown) {
  if (typeof value === 'string') commitText(value);
  else onChange(value);
}
</script>
