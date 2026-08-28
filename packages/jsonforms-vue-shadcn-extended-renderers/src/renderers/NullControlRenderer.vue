<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <Checkbox
      :id="`${control.id}-input`"
      class="jsonforms-shadcn-checkbox"
      :model-value="control.data === null"
      :disabled="!control.enabled || control.readonly"
      :autofocus="appliedOptions.focus"
      :required="control.required"
      :aria-invalid="!!control.errors"
      v-bind="shadcnProps('checkbox')"
      @update:model-value="onChange($event ? null : undefined)"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { ControlWrapper, useShadcnControl } from '@chobantonov/jsonforms-vue-shadcn-renderers';
import { Checkbox } from '@jsonforms-vue-shadcn-ui/checkbox';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  controlWrapper,
  styles,
  appliedOptions,
  onChange,
  handleFocus,
  handleBlur,
  shadcnProps,
} = useShadcnControl(useJsonFormsControl(props as RendererProps<ControlElement>));
</script>
