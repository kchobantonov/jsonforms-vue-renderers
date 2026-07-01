<template>
  <ControlWrapper
    v-bind="controlWrapper"
    :styles="styles"
    :applied-options="appliedOptions"
  >
    <CheckboxRoot
      :id="`${control.id}-input`"
      class="jsonforms-ark-checkbox"
      :model-value="control.data === null"
      :disabled="!control.enabled || control.readonly"
      @update:model-value="onChange($event ? null : undefined)"
      @focus="handleFocus"
      @blur="handleBlur"
    >
      <CheckboxIndicator>✓</CheckboxIndicator>
    </CheckboxRoot>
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
  useArkControl,
} from '@chobantonov/jsonforms-vue-ark-renderers';
import { CheckboxIndicator, CheckboxRoot } from '@ark-ui/vue/checkbox';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  controlWrapper,
  styles,
  appliedOptions,
  onChange,
  handleFocus,
  handleBlur,
} = useArkControl(useJsonFormsControl(props as RendererProps<ControlElement>));
</script>
