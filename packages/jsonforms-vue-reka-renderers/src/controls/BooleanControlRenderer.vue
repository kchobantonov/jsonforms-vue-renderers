<template>
  <ControlWrapper
    v-bind="controlWrapper"
    :styles="styles"
    :applied-options="wrapperAppliedOptions"
  >
    <span class="jsonforms-reka-checkbox-row">
      <CheckboxRoot
        :id="inputId(control)"
        class="jsonforms-reka-checkbox"
        :model-value="!!control.data"
        :disabled="isDisabled(control)"
        v-bind="rekaProps('CheckboxRoot')"
        @update:model-value="onChange"
        @focus="handleFocus"
        @blur="handleBlur"
      >
        <CheckboxIndicator class="jsonforms-reka-checkbox-indicator">
          ✓
        </CheckboxIndicator>
      </CheckboxRoot>
      <span v-if="!appliedOptions.hideCheckboxLabel">{{ computedLabel }}</span>
    </span>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { CheckboxIndicator, CheckboxRoot } from 'reka-ui';
import { computed } from 'vue';
import { useRekaControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { inputId, isDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  appliedOptions,
  rekaProps,
  computedLabel,
  controlWrapper,
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useRekaControl(useJsonFormsControl(props as RendererProps<ControlElement>));

const wrapperAppliedOptions = computed(() => ({
  ...appliedOptions.value,
  hideLabel: true,
}));
</script>
