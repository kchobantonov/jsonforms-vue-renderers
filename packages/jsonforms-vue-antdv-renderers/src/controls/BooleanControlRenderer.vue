<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="wrapperAppliedOptions">
    <PrimitiveField
      :value="control.data"
      :path="control.path"
      :disabled="isReadonlyDisabled(control)"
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
import { useAntdvControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import PrimitiveField from './PrimitiveField.vue';
import { inputId, isReadonlyDisabled } from './common';

const props = defineProps({ ...rendererProps<ControlElement>(), toggle: Boolean });
const {
  control,
  appliedOptions,
  antdvProps,
  computedLabel,
  controlWrapper,
  clearable,
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useAntdvControl(useJsonFormsControl(props as RendererProps<ControlElement>));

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
  ...antdvProps(props.toggle ? 'Switch' : 'Checkbox'),
  id: inputId(control.value),
  'aria-label': control.value.label,
  'aria-required': control.value.required || undefined,
  'aria-invalid': !!control.value.errors || undefined,
  autofocus: appliedOptions.value.focus,
  onFocus: handleFocus,
  onBlur: handleBlur,
}));
</script>
