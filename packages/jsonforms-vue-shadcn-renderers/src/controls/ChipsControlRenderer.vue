<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <ChipsField
      :dispatch-schema="props.schema"
      v-bind="{
        control,
        options: appliedOptions,
        buttons: arrayChoiceButtons,
        entryComponent: ChipEntry,
      }"
      v-on="{ change: onChange, focus: handleFocus, blur: handleBlur }"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { ChipsField } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsMultiEnumControl, type RendererProps } from '@jsonforms/vue';
import { useShadcnControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';

import ChipEntry from './ChipEntry.vue';
import { arrayChoiceButtons } from './arrayChoiceButtons';

const props = defineProps(rendererProps<ControlElement>());
const { control, appliedOptions, controlWrapper, handleFocus, handleBlur, onChange, styles } =
  useShadcnControl(useJsonFormsMultiEnumControl(props as RendererProps<ControlElement>));
</script>
