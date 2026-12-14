<template>
  <CompositeCellContent :cell="cell" :frame="CellContent">
    <template #edit-icon><EditOutlined aria-hidden="true" /></template>
  </CompositeCellContent>
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { EditOutlined } from '@ant-design/icons-vue';
import { CompositeCellContent } from '@chobantonov/jsonforms-vue-extended-renderers';
import CellContent from './CellContent.vue';

// Consume the dispatcher's generic error message so it cannot override scoped summary feedback.
const props = defineProps({ ...rendererProps<ControlElement>(), errors: String });
const { cell } = useJsonFormsCell(props as RendererProps<ControlElement>);
</script>
