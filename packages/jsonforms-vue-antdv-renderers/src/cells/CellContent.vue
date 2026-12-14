<template>
  <div class="jsonforms-antdv-cell" :class="{ 'jsonforms-antdv-cell-invalid': hasErrors }">
    <div class="jsonforms-antdv-cell-control"><slot /></div>
    <Popover
      v-if="hasErrors && usesPopover"
      v-model:open="expanded"
      trigger="click"
      :title="multiple ? summary : undefined"
    >
      <template #content><CellErrorSummary :errors="errors" /></template>
      <Button
        type="text"
        danger
        size="small"
        :aria-label="label"
        :aria-expanded="expanded"
        class="jsonforms-antdv-cell-error"
        @click.stop
        @keydown.esc.stop="expanded = false"
      >
        <ExclamationCircleOutlined aria-hidden="true" />
      </Button>
    </Popover>
    <Tooltip
      v-else-if="hasErrors"
      :title="errors"
      placement="top"
      :trigger="['hover', 'focus', 'click']"
    >
      <Button
        type="text"
        danger
        size="small"
        :aria-label="label"
        class="jsonforms-antdv-cell-error"
        @click.stop
      >
        <ExclamationCircleOutlined />
      </Button>
    </Tooltip>
  </div>
</template>
<script setup lang="ts">
import { ExclamationCircleOutlined } from '@ant-design/icons-vue';
import { Button, Popover, Tooltip } from 'ant-design-vue';
import {
  CellErrorSummary,
  useCellErrorFeedback,
} from '@chobantonov/jsonforms-vue-extended-renderers';
const props = defineProps<{ errors?: string; errorCount?: number }>();
const { hasErrors, usesPopover, multiple, expanded, summary, label } = useCellErrorFeedback(props);
</script>
<style scoped>
.jsonforms-antdv-cell {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 0.25rem;
}
.jsonforms-antdv-cell-control {
  min-width: 0;
  flex: 1;
}
.jsonforms-antdv-cell-invalid :deep(.ant-input),
.jsonforms-antdv-cell-invalid :deep(.ant-input-number),
.jsonforms-antdv-cell-invalid :deep(.ant-picker),
.jsonforms-antdv-cell-invalid :deep(.ant-select-selector) {
  border-color: var(--ant-color-error, #ff4d4f) !important;
}
.jsonforms-antdv-cell-error {
  flex: 0 0 auto;
}
</style>
