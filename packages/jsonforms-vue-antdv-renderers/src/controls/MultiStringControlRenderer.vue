<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <TextArea
      :id="inputId(control)"
      :class="styles.control.input"
      :disabled="isInputDisabled(control)"
      :readonly="control.readonly"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :status="control.errors ? 'error' : undefined"
      :value="control.data ?? ''"
      :maxlength="appliedOptions.restrict ? control.schema.maxLength : undefined"
      :rows="rows"
      v-bind="antdvProps('TextArea')"
      @update:value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { Input } from 'ant-design-vue';
import { computed } from 'vue';
import { determineClearValue, useAntdvControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { inputId, isInputDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const TextArea = Input.TextArea;
const clearValue = determineClearValue('');
const {
  control,
  appliedOptions,
  antdvProps,
  controlWrapper,
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useAntdvControl(
  useJsonFormsControl(props as RendererProps<ControlElement>),
  (value) => value || clearValue,
  300,
);
const rows = computed(() =>
  appliedOptions.value.trim && control.value.schema.maxLength !== undefined
    ? control.value.schema.maxLength
    : 3,
);
</script>
