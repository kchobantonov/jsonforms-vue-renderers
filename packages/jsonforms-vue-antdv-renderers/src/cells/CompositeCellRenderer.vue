<template>
  <CompositeCellContent
    :cell="cell"
    :frame="CellContent"
    :detail-buttons="detailButtons"
    :action-button="Button"
    :action-props="{ type: 'text', size: 'small', htmlType: 'button' }"
    :remove-action-props="{ danger: true }"
  >
    <template #edit-icon><EditOutlined aria-hidden="true" /></template>
    <template #remove-icon><CloseOutlined aria-hidden="true" /></template>
  </CompositeCellContent>
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { CloseOutlined, EditOutlined } from '@ant-design/icons-vue';
import { Button } from 'ant-design-vue';
import { CompositeCellContent } from '@chobantonov/jsonforms-vue-extended-renderers';
import { detailButtons } from '../components/rowDetailButtons';
import CellContent from './CellContent.vue';

// Consume the dispatcher's generic error message so it cannot override scoped summary feedback.
const props = defineProps({ ...rendererProps<ControlElement>(), errors: String });
const { cell } = useJsonFormsCell(props as RendererProps<ControlElement>);
</script>
