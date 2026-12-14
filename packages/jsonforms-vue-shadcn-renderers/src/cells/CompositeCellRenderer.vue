<template>
  <CompositeCellContent
    :cell="cell"
    :frame="CellContent"
    :detail-buttons="detailButtons"
    :action-button="Button"
    :action-props="{ type: 'button', variant: 'ghost', size: 'icon-xs' }"
    :remove-action-props="{ variant: 'destructive' }"
  >
    <template #edit-icon><PencilIcon aria-hidden="true" /></template>
    <template #remove-icon><XIcon aria-hidden="true" /></template>
  </CompositeCellContent>
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { PencilIcon, XIcon } from '@lucide/vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { CompositeCellContent } from '@chobantonov/jsonforms-vue-extended-renderers';
import { detailButtons } from '../components/rowDetailButtons';
import CellContent from './CellContent.vue';

// Consume the dispatcher's generic error message so it cannot override scoped summary feedback.
const props = defineProps({ ...rendererProps<ControlElement>(), errors: String });
const { cell } = useJsonFormsCell(props as RendererProps<ControlElement>);
</script>
