<template>
  <CellContent :errors="cell.errors">
    <Checkbox
      :id="inputId(cell)"
      class="jsonforms-shadcn-checkbox"
      :model-value="!!cell.data"
      :disabled="isInputDisabled(cell)"
      v-bind="shadcnProps('CheckboxRoot')"
      @update:model-value="onChange"
    />
  </CellContent>
</template>
<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { Checkbox } from '@jsonforms-vue-shadcn-ui/checkbox';
import CellContent from './CellContent.vue';
import { inputId, isInputDisabled, useShadcnCell } from './common';
const props = defineProps(rendererProps<ControlElement>());
const { cell, onChange, shadcnProps } = useShadcnCell(
  useJsonFormsCell(props as RendererProps<ControlElement>),
);
</script>
