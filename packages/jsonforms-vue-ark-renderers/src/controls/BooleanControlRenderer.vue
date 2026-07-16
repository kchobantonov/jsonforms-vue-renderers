<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="wrapperAppliedOptions">
    <CheckboxRoot
      :id="control.id"
      class="jsonforms-ark-checkbox-row"
      :checked="!!control.data"
      :disabled="isDisabled(control)"
      :invalid="!!control.errors"
      :required="control.required"
      v-bind="arkProps('CheckboxRoot')"
      @checked-change="onCheckedChange"
    >
      <CheckboxControl class="jsonforms-ark-checkbox" v-bind="arkProps('CheckboxControl')">
        <CheckboxIndicator v-bind="arkProps('CheckboxIndicator')">✓</CheckboxIndicator>
      </CheckboxControl>
      <CheckboxLabel v-if="!appliedOptions.hideCheckboxLabel">
        {{ computedLabel }}
      </CheckboxLabel>
      <CheckboxHiddenInput :id="inputId(control)" @focus="handleFocus" @blur="handleBlur" />
    </CheckboxRoot>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import {
  CheckboxControl,
  CheckboxHiddenInput,
  CheckboxIndicator,
  CheckboxLabel,
  CheckboxRoot,
} from '@ark-ui/vue/checkbox';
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
