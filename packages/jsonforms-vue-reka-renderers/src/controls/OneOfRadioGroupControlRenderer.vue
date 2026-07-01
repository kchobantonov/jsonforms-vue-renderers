<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <RadioGroupRoot
      class="jsonforms-reka-radio-group"
      :model-value="control.data"
      :disabled="isDisabled(control)"
      v-bind="rekaProps('RadioGroupRoot')"
      @update:model-value="onChange"
    >
      <label
        v-for="option in options"
        :key="String(option.value)"
        class="jsonforms-reka-radio-row"
      >
        <RadioGroupItem
          :value="option.value"
          class="jsonforms-reka-radio"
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
} from 'reka-ui';
import { computed } from 'vue';
import { useRekaControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { enumOptions, isDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  appliedOptions,
  rekaProps,
  controlWrapper,
  onChange,
  styles,
} = useRekaControl(useJsonFormsOneOfEnumControl(props as RendererProps<ControlElement>));
const options = computed(() => enumOptions(control.value));
</script>
