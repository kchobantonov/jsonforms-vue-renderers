<template>
  <ControlWrapper
    v-bind="controlWrapper"
    :styles="styles"
    :applied-options="wrapperAppliedOptions"
  >
    <Checkbox
      :checked="!!control.data"
      :disabled="isReadonlyDisabled(control)"
      v-bind="antdvProps('Checkbox')"
      @update:checked="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
    >
      <template v-if="!appliedOptions.hideCheckboxLabel">{{ computedLabel }}</template>
    </Checkbox>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { Checkbox } from 'ant-design-vue';
import { computed } from 'vue';
import { useAntdvControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { isReadonlyDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  appliedOptions,
  antdvProps,
  computedLabel,
  controlWrapper,
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useAntdvControl(useJsonFormsControl(props as RendererProps<ControlElement>));

const wrapperAppliedOptions = computed(() => ({
  ...appliedOptions.value,
  hideLabel: true,
}));
</script>
