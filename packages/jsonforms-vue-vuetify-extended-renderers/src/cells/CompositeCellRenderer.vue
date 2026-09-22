<template>
  <CellContent :errors="cell.errors"
    ><v-btn
      block
      variant="text"
      class="jsonforms-vuetify-composite-cell"
      :disabled="!cell.enabled"
      @click="open = true"
      ><span>{{ Array.isArray(cell.data) ? '[]' : '{}' }}</span
      ><span class="summary">{{ summary }}</span
      ><v-icon class="edit" size="small">mdi-pencil</v-icon></v-btn
    ><v-dialog v-model="open" max-width="42rem"
      ><v-card :title="cell.schema.title ?? 'Edit details'"
        ><v-card-text
          ><DispatchRenderer
            :schema="cell.schema"
            :uischema="detail"
            :path="cell.path"
            :enabled="cell.enabled"
            :readonly="cell.readonly"
            :renderers="cell.renderers"
            :cells="cell.cells" /></v-card-text
        ><v-card-actions
          ><v-spacer /><v-btn @click="open = false">Done</v-btn></v-card-actions
        ></v-card
      ></v-dialog
    ></CellContent
  >
</template>
<script setup lang="ts">
import { Paths, Resolve, type ControlElement } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsCell,
  type RendererProps,
} from '@jsonforms/vue';
import { computed, ref } from 'vue';
import { VBtn, VCard, VCardActions, VCardText, VDialog, VIcon, VSpacer } from 'vuetify/components';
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
.jsonforms-vuetify-composite-cell {
  display: flex;
  min-width: 0;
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
.jsonforms-vuetify-composite-cell:hover .edit,
.jsonforms-vuetify-composite-cell:focus-visible .edit {
  opacity: 1;
}
</style>
