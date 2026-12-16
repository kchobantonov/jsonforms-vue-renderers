<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <PrimitiveField
      kind="null"
      v-bind="primitiveFieldState(control)"
      :clearable="clearable"
      :input-props="inputProps"
      @change="onChange"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { primitiveFieldState } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import {
  ControlWrapper,
  PrimitiveField,
  useShadcnControl,
} from '@chobantonov/jsonforms-vue-shadcn-renderers';
import { computed } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  controlWrapper,
  styles,
  appliedOptions,
  clearable,
  onChange,
  handleFocus,
  handleBlur,
  shadcnProps,
} = useShadcnControl(useJsonFormsControl(props as RendererProps<ControlElement>));

const inputProps = computed(() => ({
  ...shadcnProps('checkbox'),
  id: control.value.id + '-input',
  'aria-label': control.value.label,
  'aria-required': control.value.required || undefined,
  'aria-invalid': !!control.value.errors || undefined,
  autofocus: appliedOptions.value.focus,
  onFocus: handleFocus,
  onBlur: handleBlur,
}));
</script>
