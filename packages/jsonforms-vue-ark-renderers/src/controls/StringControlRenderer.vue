<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <ClearableField
      :show="clearable && control.data !== '' && control.data != null"
      :disabled="isDisabled(control)"
      @clear="onChange(clearValue)"
    >
      <FieldInput
        :id="inputId(control)"
        :class="styles.control.input"
        :disabled="isDisabled(control)"
        :readonly="control.readonly"
        :autofocus="appliedOptions.focus"
        :placeholder="appliedOptions.placeholder"
        :aria-invalid="!!control.errors"
        :value="control.data ?? ''"
        :maxlength="appliedOptions.restrict ? control.schema.maxLength : undefined"
        :list="suggestions ? control.id + '-suggestions' : undefined"
        v-bind="arkProps('FieldInput')"
        @input="onChange(($event.target as HTMLInputElement).value)"
        @focus="handleFocus"
        @blur="handleBlur"
      />
    </ClearableField>
    <datalist v-if="suggestions" :id="control.id + '-suggestions'">
      <option v-for="value in suggestions" :key="value" :value="value" />
    </datalist>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { FieldInput } from '@ark-ui/vue/field';
import every from 'lodash/every';
import isArray from 'lodash/isArray';
import isString from 'lodash/isString';
import { computed } from 'vue';
import { determineClearValue, useArkControl } from '../util';
import ClearableField from './ClearableField.vue';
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

const suggestions = computed(() => {
  const values = control.value.uischema.options?.suggestion;
  return isArray(values) && every(values, isString) ? values : undefined;
});
</script>
