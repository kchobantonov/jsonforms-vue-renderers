<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="wrapperAppliedOptions">
    <PrimitiveField
      :value="control.data"
      :path="control.path"
      :disabled="isDisabled(control)"
      :clearable="clearable"
      :toggle="toggle"
      :label="inlineLabel"
      :input-props="inputProps"
      @change="onChange"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';
import { useShadcnControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import PrimitiveField from './PrimitiveField.vue';
import { inputId, isDisabled } from './common';

const props = defineProps({ ...rendererProps<ControlElement>(), toggle: Boolean });
const {
  control,
  appliedOptions,
  shadcnProps,
  computedLabel,
  controlWrapper,
  clearable,
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useShadcnControl(useJsonFormsControl(props as RendererProps<ControlElement>));

const wrapperAppliedOptions = computed(() => ({
  ...appliedOptions.value,
  hideLabel: !props.toggle || appliedOptions.value.hideLabel,
}));
const inlineLabel = computed(() =>
  props.toggle || appliedOptions.value.hideLabel || appliedOptions.value.hideCheckboxLabel
    ? undefined
    : computedLabel.value,
);
const inputProps = computed(() => ({
  ...shadcnProps(props.toggle ? 'SwitchRoot' : 'CheckboxRoot'),
  id: inputId(control.value),
  'aria-label': control.value.label,
  'aria-required': control.value.required || undefined,
  'aria-invalid': !!control.value.errors || undefined,
  autofocus: appliedOptions.value.focus,
  onFocus: handleFocus,
  onBlur: handleBlur,
}));
</script>
