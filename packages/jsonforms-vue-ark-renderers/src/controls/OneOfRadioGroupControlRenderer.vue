<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <RadioGroupRoot
      class="jsonforms-ark-radio-group"
      :value="control.data"
      :disabled="isDisabled(control)"
      v-bind="arkProps('RadioGroupRoot')"
      @value-change="onValueChange"
    >
      <label
        v-for="option in options"
        :key="String(option.value)"
        class="jsonforms-ark-radio-row"
      >
        <RadioGroupItem
          :value="option.value"
          class="jsonforms-ark-radio"
          :disabled="isDisabled(control)"
        >
          <RadioGroupIndicator>•</RadioGroupIndicator>
        </RadioGroupItem>
        {{ option.label }}
      </label>
    </RadioGroupRoot>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsOneOfEnumControl, type RendererProps } from '@jsonforms/vue';
import {
  RadioGroupIndicator,
  RadioGroupItem,
  RadioGroupRoot,
} from '@ark-ui/vue/radio-group';
import { computed } from 'vue';
import { useArkControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { enumOptions, isDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  appliedOptions,
  arkProps,
  controlWrapper,
  onChange,
  styles,
} = useArkControl(useJsonFormsOneOfEnumControl(props as RendererProps<ControlElement>));

const options = computed(() => enumOptions(control.value));
const onValueChange = (details: { value: any }) => {
  onChange(details.value);
};
</script>
