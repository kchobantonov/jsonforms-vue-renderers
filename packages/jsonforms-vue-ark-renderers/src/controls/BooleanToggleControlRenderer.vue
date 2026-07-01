<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <SwitchRoot
      :id="inputId(control)"
      class="jsonforms-ark-switch"
      :checked="!!control.data"
      :disabled="isDisabled(control)"
      v-bind="arkProps('SwitchRoot')"
      @checked-change="onCheckedChange"
      @focus="handleFocus"
      @blur="handleBlur"
    >
      <SwitchThumb class="jsonforms-ark-switch-thumb" />
    </SwitchRoot>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { SwitchRoot, SwitchThumb } from '@ark-ui/vue/switch';
import { useArkControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { inputId, isDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  appliedOptions,
  arkProps,
  controlWrapper,
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useArkControl(useJsonFormsControl(props as RendererProps<ControlElement>));

const onCheckedChange = (details: { checked: boolean }) => {
  onChange(details.checked);
};
</script>
