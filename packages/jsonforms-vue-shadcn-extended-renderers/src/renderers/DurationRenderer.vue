<template>
  <ControlWrapper
    v-bind="controlWrapper"
    :styles="styles"
    :applied-options="appliedOptions"
  >
    <input
      :id="`${control.id}-input`"
      :class="styles.control.input"
      :value="typeof control.data === 'string' ? control.data : ''"
      :disabled="!control.enabled || control.readonly"
      :readonly="control.readonly"
      :placeholder="appliedOptions.placeholder ?? 'P1Y2M3DT4H5M6S'"
      :aria-invalid="!!control.errors"
      @input="onChange(($event.target as HTMLInputElement).value || undefined)"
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
  useShadcnControl,
} from '@chobantonov/jsonforms-vue-shadcn-renderers';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  controlWrapper,
  styles,
  appliedOptions,
  onChange,
  handleFocus,
  handleBlur,
} = useShadcnControl(useJsonFormsControl(props as RendererProps<ControlElement>));
</script>
