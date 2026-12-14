<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <ClearableField :show="clearable && !!value" :disabled="isDisabled(control)" @clear="clearText">
      <Input
        :id="inputId(control)"
        :aria-label="appliedOptions.hideLabel ? control.label : undefined"
        :class="styles.control.input"
        :disabled="isDisabled(control)"
        :readonly="control.readonly"
        :autofocus="appliedOptions.focus"
        :placeholder="appliedOptions.placeholder"
        :aria-invalid="!!control.errors"
        :value="value"
        :list="control.id + '-anyof'"
        v-bind="mergeProps(textInput, shadcnProps('Input'))"
        @input="commitText(($event.target as HTMLInputElement).value)"
        @focus="handleFocus"
        @blur="handleBlur"
      />
    </ClearableField>
    <datalist :id="control.id + '-anyof'">
      <option v-for="value in options" :key="value" :value="value" />
    </datalist>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { stringEnumSuggestions, useTextInput } from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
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

const options = computed(() => stringEnumSuggestions(control.value.schema) ?? []);
const {
  value,
  events: textInput,
  commitText,
  clearText,
} = useTextInput(control, appliedOptions, flushTextChange, onChange, undefined, pendingTextValue);
</script>
