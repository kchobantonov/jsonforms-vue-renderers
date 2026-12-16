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
  maskFormat,
  text: { value, events: textInput, commitText, clearText },
} = useAntdvTextControl(
  useJsonFormsControl(props as RendererProps<ControlElement>),
  determineClearValue(''),
  { mask: true, nativeComposition: true },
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
