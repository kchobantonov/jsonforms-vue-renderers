<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <Switch
      :checked="!!control.data"
      :disabled="isReadonlyDisabled(control)"
      v-bind="antdvProps('Switch')"
      @update:checked="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { Switch } from 'ant-design-vue';
import { useAntdvControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { isReadonlyDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  appliedOptions,
  antdvProps,
  controlWrapper,
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useAntdvControl(useJsonFormsControl(props as RendererProps<ControlElement>));
</script>
