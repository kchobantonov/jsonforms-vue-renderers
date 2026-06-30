<template>
  <ControlWrapper
    v-bind="controlWrapper"
    :styles="styles"
    :applied-options="appliedOptions"
  >
    <Input
      :id="`${control.id}-input`"
      :class="styles.control.input"
      :value="typeof control.data === 'string' ? control.data : ''"
      :disabled="!control.enabled"
      :readonly="control.readonly"
      :placeholder="appliedOptions.placeholder ?? 'P1Y2M3DT4H5M6S'"
      :status="control.errors ? 'error' : undefined"
      allow-clear
      @update:value="onChange($event || undefined)"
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
import { Input } from 'ant-design-vue';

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
