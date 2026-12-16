<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <TemporalPicker
      :mode="mode"
      v-bind="pickerOptions"
      :model-value="control.data"
      :schema="control.schema"
      :id="inputId(control)"
      :path="control.path"
      :input-class="styles.control.input"
      :adornments="appliedOptions"
      :input-props="shadcnProps('Input')"
      :disabled="isReadonlyInputDisabled(control)"
      :readonly="control.readonly"
      :clearable="clearable"
      :invalid="!!control.errors"
      @update:model-value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { isReadonlyInputDisabled } from '@chobantonov/jsonforms-vue-renderer-common';
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import TemporalPicker from '../components/TemporalPicker.vue';
import {
  type TemporalMode,
  useTemporalPickerOptions,
} from '../components/useTemporalPickerOptions';
import { determineClearValue, useShadcnControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { inputId } from './common';

import type { PropType } from 'vue';

const props = defineProps({
  ...rendererProps<ControlElement>(),
  mode: { type: String as PropType<TemporalMode>, required: true },
});
const clearValue = determineClearValue('');
const {
  control,
  clearable,
  appliedOptions,
  shadcnProps,
  controlWrapper,
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useShadcnControl(
  useJsonFormsControl(props as RendererProps<ControlElement>),
  (value) => value || clearValue,
);
const pickerOptions = useTemporalPickerOptions(props.mode, appliedOptions);
</script>
