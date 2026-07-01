<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <RadioGroup
      :id="inputId(control)"
      :class="styles.control.input"
      :disabled="isReadonlyDisabled(control)"
      :autofocus="appliedOptions.focus"
      :status="control.errors ? 'error' : undefined"
      :value="control.data"
      :options="selectOptions(control)"
      v-bind="antdvProps('RadioGroup')"
      @update:value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsOneOfEnumControl, type RendererProps } from '@jsonforms/vue';
import { Radio } from 'ant-design-vue';
import { useAntdvControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { inputId, isReadonlyDisabled, selectOptions } from './common';

const props = defineProps(rendererProps<ControlElement>());
const RadioGroup = Radio.Group;
const {
  control,
  appliedOptions,
  antdvProps,
  controlWrapper,
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useAntdvControl(useJsonFormsOneOfEnumControl(props as RendererProps<ControlElement>));
</script>
