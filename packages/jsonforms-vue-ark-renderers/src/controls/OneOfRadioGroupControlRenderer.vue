<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <RadioGroupRoot
      class="jsonforms-ark-radio-group"
      :model-value="
        control.data === undefined || control.data === null ? null : String(control.data)
      "
      :disabled="isDisabled(control)"
      :invalid="!!control.errors"
      :required="control.required"
      v-bind="arkProps('RadioGroupRoot')"
      @value-change="onValueChange"
    >
      <RadioGroupItem
        v-for="option in options"
        :key="String(option.value)"
        :value="String(option.value)"
        class="jsonforms-ark-radio-row"
      >
        <RadioGroupItemControl class="jsonforms-ark-radio" />
        <RadioGroupItemText>{{ option.label }}</RadioGroupItemText>
        <RadioGroupItemHiddenInput />
      </RadioGroupItem>
    </RadioGroupRoot>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsOneOfEnumControl, type RendererProps } from '@jsonforms/vue';
import {
  RadioGroupItem,
  RadioGroupItemControl,
  RadioGroupItemHiddenInput,
  RadioGroupItemText,
  RadioGroupRoot,
} from '@ark-ui/vue/radio-group';
import { computed } from 'vue';
import { useArkControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { enumOptions, isDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const { control, appliedOptions, arkProps, controlWrapper, onChange, styles } = useArkControl(
  useJsonFormsOneOfEnumControl(props as RendererProps<ControlElement>),
);

const options = computed(() => enumOptions(control.value));
const onValueChange = (details: { value: any }) => {
  onChange(options.value.find((option) => String(option.value) === details.value)?.value);
};
</script>
