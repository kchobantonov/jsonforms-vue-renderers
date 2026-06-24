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
import {
  ControlWrapper,
  usePrimeVueControl,
} from '@chobantonov/jsonforms-vue-primevue-renderers';
import Checkbox from 'primevue/checkbox';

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
