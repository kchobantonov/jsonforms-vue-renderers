<template>
  <ControlWrapper
    v-bind="controlWrapper"
    :styles="styles"
    :applied-options="wrapperAppliedOptions"
  >
    <span class="jsonforms-shadcn-checkbox-row">
      <CheckboxRoot
        :id="inputId(control)"
        class="jsonforms-shadcn-checkbox"
        :model-value="!!control.data"
        :disabled="isDisabled(control)"
        v-bind="shadcnProps('CheckboxRoot')"
        @update:model-value="onChange"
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
import { CheckboxIndicator, CheckboxRoot } from 'reka-ui';
import { computed } from 'vue';
import { useShadcnControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { inputId, isDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  appliedOptions,
  shadcnProps,
  computedLabel,
  controlWrapper,
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useShadcnControl(useJsonFormsControl(props as RendererProps<ControlElement>));

const wrapperAppliedOptions = computed(() => ({
  ...appliedOptions.value,
  hideLabel: true,
}));
</script>
