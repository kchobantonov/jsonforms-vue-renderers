<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="wrapperAppliedOptions">
    <PrimitiveField v-bind="fieldProps" @change="onChange" />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { useBooleanFieldPresentation } from '@chobantonov/jsonforms-vue-extended-renderers';
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { useShadcnControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import PrimitiveField from './PrimitiveField.vue';
import { inputId } from './common';

const props = defineProps({ ...rendererProps<ControlElement>(), toggle: Boolean });
const binding = useShadcnControl(useJsonFormsControl(props as RendererProps<ControlElement>));
const { controlWrapper, onChange, styles } = binding;
const { wrapperAppliedOptions, fieldProps } = useBooleanFieldPresentation(
  binding,
  () => props.toggle,
  inputId,
  () => binding.shadcnProps(props.toggle ? 'SwitchRoot' : 'CheckboxRoot'),
);
</script>
