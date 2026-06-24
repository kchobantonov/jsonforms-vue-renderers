<template>
  <ControlWrapper
    v-bind="controlWrapper"
    :styles="styles"
    :is-focused="isFocused"
    :applied-options="appliedOptions"
  >
    <InputText
      :id="`${control.id}-input`"
      :class="styles.control.input"
      :model-value="typeof control.data === 'string' ? control.data : ''"
      :disabled="!control.enabled"
      :placeholder="appliedOptions.placeholder ?? 'P1Y2M3DT4H5M6S'"
      :invalid="!!control.errors"
      @update:model-value="onChange($event || undefined)"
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
import InputText from 'primevue/inputtext';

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
