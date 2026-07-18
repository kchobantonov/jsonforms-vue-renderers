<template>
  <div class="jsonforms-antdv-cell" :class="{ 'jsonforms-antdv-cell-invalid': hasErrors }">
    <div class="jsonforms-antdv-cell-control"><slot /></div>
    <Tooltip v-if="hasErrors" :title="errors" placement="top">
      <Button
        type="text"
        danger
        size="small"
        :aria-label="`Validation error: ${errors}`"
        class="jsonforms-antdv-cell-error"
      >
        <ExclamationCircleOutlined />
      </Button>
    </Tooltip>
  </div>
</template>
<script setup lang="ts">
import { ExclamationCircleOutlined } from '@ant-design/icons-vue';
import { Button, Tooltip } from 'ant-design-vue';
import { computed } from 'vue';
const props = defineProps<{ errors?: string }>();
const hasErrors = computed(() => !!props.errors?.trim());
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
