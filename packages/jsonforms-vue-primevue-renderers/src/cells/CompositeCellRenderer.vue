<template>
  <CellContent :errors="cell.errors">
    <Button
      text
      class="jsonforms-primevue-composite-cell"
      :disabled="!cell.enabled"
      @click="open = true"
    >
      <span>{{ Array.isArray(cell.data) ? '[]' : '{}' }}</span
      ><span class="summary">{{ summary }}</span
      ><i class="pi pi-pencil edit" />
    </Button>
    <Dialog
      v-model:visible="open"
      modal
      :header="cell.schema.title ?? 'Edit details'"
      :style="{ width: 'min(42rem, calc(100vw - 2rem))' }"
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
    </Dialog>
  </CellContent>
</template>
<script lang="ts">
import { Paths, Resolve, type ControlElement } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsCell,
  type RendererProps,
} from '@jsonforms/vue';
import Button from 'primevue/button';
import Dialog from 'primevue/dialog';
import { computed, defineComponent, ref } from 'vue';
import CellContent from './CellContent.vue';
export default defineComponent({
  name: 'composite-cell-renderer',
  components: { Button, CellContent, Dialog, DispatchRenderer },
  props: rendererProps<ControlElement>(),
  setup(props: RendererProps<ControlElement>) {
    const { cell } = useJsonFormsCell(props);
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
      () =>
        options.value?.detail ?? { type: 'Control', scope: '#', label: false },
    );
    return { cell, detail, open, summary };
  },
});
</script>
<style scoped>
.jsonforms-primevue-composite-cell {
  display: flex;
  width: 100%;
  min-width: 0;
  align-items: center;
  gap: 0.5rem;
  justify-content: flex-start;
}
.summary {
  overflow: hidden;
  flex: 1;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: start;
}
.edit {
  opacity: 0;
}
.jsonforms-primevue-composite-cell:hover .edit,
.jsonforms-primevue-composite-cell:focus-visible .edit {
  opacity: 1;
}
</style>
