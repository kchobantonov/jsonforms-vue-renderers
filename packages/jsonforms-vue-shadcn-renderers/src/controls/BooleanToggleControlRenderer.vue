<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <SwitchRoot
      :id="inputId(control)"
      class="jsonforms-shadcn-switch"
      :model-value="!!control.data"
      :disabled="isDisabled(control)"
      v-bind="shadcnProps('SwitchRoot')"
      @update:model-value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
    >
      <SwitchThumb class="jsonforms-shadcn-switch-thumb" />
    </SwitchRoot>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { SwitchRoot, SwitchThumb } from 'reka-ui';
import { useShadcnControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { inputId, isDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  appliedOptions,
  shadcnProps,
  controlWrapper,
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useShadcnControl(useJsonFormsControl(props as RendererProps<ControlElement>));
</script>
