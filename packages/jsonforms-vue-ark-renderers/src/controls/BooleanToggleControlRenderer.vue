<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <SwitchRoot
      :id="control.id"
      class="jsonforms-ark-switch-root"
      :checked="!!control.data"
      :disabled="isDisabled(control)"
      :invalid="!!control.errors"
      :required="control.required"
      v-bind="arkProps('SwitchRoot')"
      @checked-change="onCheckedChange"
    >
      <SwitchControl class="jsonforms-ark-switch" v-bind="arkProps('SwitchControl')">
        <SwitchThumb class="jsonforms-ark-switch-thumb" v-bind="arkProps('SwitchThumb')" />
      </SwitchControl>
      <SwitchHiddenInput :id="inputId(control)" @focus="handleFocus" @blur="handleBlur" />
    </SwitchRoot>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { SwitchControl, SwitchHiddenInput, SwitchRoot, SwitchThumb } from '@ark-ui/vue/switch';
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
