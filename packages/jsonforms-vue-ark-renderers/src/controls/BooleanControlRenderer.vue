<template>
  <ControlWrapper
    v-bind="controlWrapper"
    :styles="styles"
    :applied-options="wrapperAppliedOptions"
  >
    <span class="jsonforms-ark-checkbox-row">
      <CheckboxRoot
        :id="inputId(control)"
        class="jsonforms-ark-checkbox"
        :checked="!!control.data"
        :disabled="isDisabled(control)"
        v-bind="arkProps('CheckboxRoot')"
        @checked-change="onCheckedChange"
        @focus="handleFocus"
        @blur="handleBlur"
      >
        <CheckboxIndicator>✓</CheckboxIndicator>
      </CheckboxRoot>
      <span v-if="!appliedOptions.hideCheckboxLabel">{{ computedLabel }}</span>
    </span>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { CheckboxIndicator, CheckboxRoot } from '@ark-ui/vue/checkbox';
import { computed } from 'vue';
import { useArkControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { inputId, isDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  appliedOptions,
  arkProps,
  computedLabel,
  controlWrapper,
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useArkControl(useJsonFormsControl(props as RendererProps<ControlElement>));

const onCheckedChange = (details: { checked: boolean | 'indeterminate' }) => {
  onChange(details.checked === true);
};

const wrapperAppliedOptions = computed(() => ({
  ...appliedOptions.value,
  hideLabel: true,
}));
</script>
