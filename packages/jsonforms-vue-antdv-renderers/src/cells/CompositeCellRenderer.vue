<template>
  <CellContent :errors="cell.errors">
    <Button
      type="text"
      block
      class="jsonforms-antdv-composite-cell"
      :disabled="!cell.enabled"
      @click="open = true"
    >
      <span>{{ Array.isArray(cell.data) ? '[]' : '{}' }}</span
      ><span class="summary">{{ summary }}</span
      ><EditOutlined class="edit" />
    </Button>
    <Modal
      v-model:open="open"
      :title="cell.schema.title ?? 'Edit details'"
      :footer="null"
      width="min(42rem, calc(100vw - 2rem))"
    >
      <DispatchRenderer
        :schema="cell.schema"
        :uischema="detail"
        :path="cell.path"
        :enabled="cell.enabled"
        :readonly="cell.readonly"
        :renderers="cell.renderers"
        :cells="cell.cells"
      />
    </Modal>
  </CellContent>
</template>
<script setup lang="ts">
import { Paths, Resolve, type ControlElement } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsCell,
  type RendererProps,
} from '@jsonforms/vue';
import { EditOutlined } from '@ant-design/icons-vue';
import { Button, Modal } from 'ant-design-vue';
import { computed, ref } from 'vue';
import CellContent from './CellContent.vue';
const props = defineProps(rendererProps<ControlElement>());
const { cell } = useJsonFormsCell(props as RendererProps<ControlElement>);
const open = ref(false);
const options = computed(
  () =>
    cell.value.uischema.options as
      | { summary?: ControlElement; detail?: ControlElement }
      | undefined,
);
const summaryValue = computed(() =>
  !Array.isArray(cell.value.data) && options.value?.summary?.scope
    ? Resolve.data(cell.value.data, Paths.fromScoped(options.value.summary))
    : undefined,
);
const summary = computed(() =>
  summaryValue.value != null
    ? String(summaryValue.value)
    : Array.isArray(cell.value.data)
      ? `${cell.value.data.length} ${cell.value.data.length === 1 ? 'item' : 'items'}`
      : cell.value.data && typeof cell.value.data === 'object'
        ? (cell.value.schema.title ?? 'View details')
        : 'Not set',
);
const detail = computed(
  () => options.value?.detail ?? { type: 'Control', scope: '#', label: false },
);
</script>
<style scoped>
.jsonforms-antdv-composite-cell {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  text-align: start;
}
.summary {
  overflow: hidden;
  flex: 1;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.edit {
  opacity: 0;
}
.jsonforms-antdv-composite-cell:hover .edit,
.jsonforms-antdv-composite-cell:focus-visible .edit {
  opacity: 1;
}
</style>
