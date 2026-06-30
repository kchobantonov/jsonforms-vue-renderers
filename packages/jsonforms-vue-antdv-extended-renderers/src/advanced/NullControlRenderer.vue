<template>
  <ControlWrapper
    v-bind="controlWrapper"
    :styles="styles"
    :applied-options="appliedOptions"
  >
    <Checkbox
      :checked="control.data === null"
      :disabled="!control.enabled || control.readonly"
      @update:checked="onChange($event ? null : undefined)"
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
  useAntdvControl,
} from '@chobantonov/jsonforms-vue-antdv-renderers';
import { Checkbox } from 'ant-design-vue';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  controlWrapper,
  styles,
  appliedOptions,
  onChange,
  handleFocus,
  handleBlur,
} = useAntdvControl(useJsonFormsControl(props as RendererProps<ControlElement>));
</script>
