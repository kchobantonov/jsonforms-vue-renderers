<template>
  <CellContent :errors="cell.errors">
    <Button
      type="button"
      variant="ghost"
      class="jsonforms-shadcn-composite-cell"
      :disabled="!cell.enabled"
      @click="dialogOpen = true"
    >
      <ListIcon
        v-if="Array.isArray(cell.data)"
        class="jsonforms-shadcn-composite-type-icon"
        aria-hidden="true"
      />
      <BracesIcon v-else class="jsonforms-shadcn-composite-type-icon" aria-hidden="true" />
      <span class="jsonforms-shadcn-composite-summary">{{ summary }}</span>
      <PencilIcon class="jsonforms-shadcn-composite-edit" aria-hidden="true" />
    </Button>
    <Dialog v-model:open="dialogOpen">
      <DialogContent class="jsonforms-shadcn-cell-dialog">
        <DialogHeader>
          <DialogTitle>{{ cell.schema.title ?? 'Edit details' }}</DialogTitle>
          <Button
            type="button"
            variant="outline"
            size="icon-xs"
            aria-label="Close"
            @click="dialogOpen = false"
          >
            <XIcon aria-hidden="true" />
          </Button>
        </DialogHeader>
        <DispatchRenderer
          :schema="cell.schema"
          :uischema="detail"
          :path="cell.path"
          :enabled="cell.enabled"
          :readonly="cell.readonly"
          :renderers="cell.renderers"
          :cells="cell.cells"
        />
        <DialogFooter>
          <Button type="button" variant="outline" @click="dialogOpen = false">Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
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
import { BracesIcon, ListIcon, PencilIcon, XIcon } from '@lucide/vue';
import { computed, ref } from 'vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@jsonforms-vue-shadcn-ui/dialog';
import CellContent from './CellContent.vue';
const props = defineProps(rendererProps<ControlElement>());
const { cell } = useJsonFormsCell(props as RendererProps<ControlElement>);
const dialogOpen = ref(false);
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
const summary = computed(() => {
  if (summaryValue.value !== undefined && summaryValue.value !== null)
    return String(summaryValue.value);
  if (Array.isArray(cell.value.data))
    return `${cell.value.data.length} ${cell.value.data.length === 1 ? 'item' : 'items'}`;
  if (cell.value.data && typeof cell.value.data === 'object')
    return cell.value.schema.title ?? 'View details';
  return 'Not set';
});
const detail = computed(
  () => options.value?.detail ?? { type: 'Control', scope: '#', label: false },
);
</script>
<style scoped>
.jsonforms-shadcn-composite-cell {
  display: flex;
  width: 100%;
  min-width: 0;
  align-items: center;
  gap: 0.5rem;
  height: 2rem;
  padding: 0 0.5rem;
  border: 0;
  border-radius: 0.375rem;
  background: transparent;
  color: inherit;
  text-align: start;
}
.jsonforms-shadcn-composite-cell:hover {
  background: var(--jsonforms-shadcn-muted-background);
}
.jsonforms-shadcn-composite-type-icon {
  width: 1rem;
  height: 1rem;
  flex: 0 0 1rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
  color: var(--jsonforms-shadcn-muted);
}
.jsonforms-shadcn-composite-summary {
  overflow: hidden;
  flex: 1;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.jsonforms-shadcn-composite-edit {
  width: 0.875rem;
  height: 0.875rem;
  flex: 0 0 0.875rem;
  color: var(--jsonforms-shadcn-muted);
  opacity: 0;
}
.jsonforms-shadcn-composite-cell:hover .jsonforms-shadcn-composite-edit,
.jsonforms-shadcn-composite-cell:focus-visible .jsonforms-shadcn-composite-edit {
  opacity: 1;
}
.jsonforms-shadcn-cell-dialog {
  width: min(42rem, calc(100vw - 2rem));
  max-height: 85vh;
  overflow: auto;
  padding: 1rem;
  border: 1px solid var(--jsonforms-shadcn-border);
  border-radius: 0.5rem;
  background: var(--jsonforms-shadcn-surface);
  color: var(--jsonforms-shadcn-text);
}
</style>
