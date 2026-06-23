<template>
  <ControlWrapper
    v-bind="controlWrapper"
    :styles="styles"
    :is-focused="isFocused"
    :applied-options="appliedOptions"
  >
    <Checkbox
      :input-id="`${control.id}-input`"
      binary
      :model-value="control.data === null"
      :disabled="!control.enabled"
      @update:model-value="onChange($event ? null : undefined)"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsControl,
  type RendererProps,
} from '@jsonforms/vue';
import Checkbox from 'primevue/checkbox';
import ControlWrapper from '../controls/ControlWrapper.vue';
import { usePrimeVueControl } from '../util';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  controlWrapper,
  styles,
  isFocused,
  appliedOptions,
  onChange,
  handleFocus,
  handleBlur,
} = usePrimeVueControl(
  useJsonFormsControl(props as RendererProps<ControlElement>),
);
</script>
