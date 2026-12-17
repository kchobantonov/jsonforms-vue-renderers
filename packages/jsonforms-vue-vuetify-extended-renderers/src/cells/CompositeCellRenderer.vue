<template>
  <CompositeCellContent
    :cell="cell"
    :frame="CellContent"
    :detail-buttons="detailButtons"
    :confirmation-surface="MixedConfirmationDialog"
    :action-button="VBtn"
    :action-props="{ type: 'button', icon: true, variant: 'text', size: 'x-small' }"
    :remove-action-props="{ color: 'error', rounded: 'circle', size: 24 }"
  >
    <template #edit-icon><VIcon icon="mdi-pencil" size="small" aria-hidden="true" /></template>
    <template #remove-icon><VIcon icon="$clear" :size="20" aria-hidden="true" /></template>
  </CompositeCellContent>
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { VBtn, VIcon } from 'vuetify/components';
import { CompositeCellContent } from '@chobantonov/jsonforms-vue-extended-renderers';
import { detailButtons } from '../components/rowDetailButtons';
import MixedConfirmationDialog from '../overrides/MixedConfirmationDialog.vue';
import CellContent from './CellContent.vue';

// Consume the dispatcher's generic error message so it cannot override scoped summary feedback.
const props = defineProps({ ...rendererProps<ControlElement>(), errors: String });
const { cell } = useJsonFormsCell(props as RendererProps<ControlElement>);
</script>
