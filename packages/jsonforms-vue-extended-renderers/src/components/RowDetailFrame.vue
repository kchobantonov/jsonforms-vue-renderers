<template>
  <div
    ref="frame"
    class="jsonforms-detail-frame"
    tabindex="-1"
    :data-placement="visible ? orientation : undefined"
  >
    <component
      :is="panes ?? RowDetailNativePanes"
      :visible="visible"
      :orientation="orientation"
      :resizable="resizable"
      :label="state.text('collection.resizeDetails', 'Resize table and details')"
      :container="frame"
    >
      <slot />
      <template #details>
        <aside class="jsonforms-detail-panel" :aria-label="title">
          <p v-if="state.selectedIndex.value === undefined">
            {{ state.text('collection.selectDetails', 'Select an item to view details') }}
          </p>
          <DispatchRenderer
            v-else
            :key="state.rowPath.value"
            :schema="schema"
            :uischema="state.layout.value"
            :path="state.rowPath.value"
            :enabled="!state.readonly.value"
            :readonly="state.readonly.value"
          />
        </aside>
      </template>
    </component>
    <CollectionDetailDialog
      v-if="state.dialog.value"
      :title="title"
      :options="state.dialogOptions.value"
      :buttons="buttons"
      @dismiss="state.close()"
    >
      <p v-if="state.stale.value" role="status">
        {{
          state.text(
            'collection.detailConflict',
            'This row changed. Close and reopen its details to edit the latest value.',
          )
        }}
      </p>
      <TupleDetailDraft
        :ref="setDraft"
        :schema="schema"
        :layout="state.layout.value"
        :path="state.rowPath.value"
        :readonly="state.readonly.value || state.stale.value"
      />
      <template #actions>
        <component
          :is="actionButton"
          v-bind="cancelButton"
          :title="state.text('composite.cancelTooltip', 'Discard changes and close.')"
          @click="state.close()"
        >
          {{ cancelLabel }}
        </component>
        <component
          v-if="!state.readonly.value"
          :is="actionButton"
          v-bind="applyButton"
          :disabled="state.stale.value"
          :title="state.text('composite.applyTooltip', 'Apply changes and close.')"
          @click="state.apply()"
        >
          {{ applyLabel }}
        </component>
      </template>
    </CollectionDetailDialog>
  </div>
</template>

<script setup lang="ts">
import { ExtendedDispatchRenderer as DispatchRenderer } from './ExtendedDispatchRenderer';
import type { JsonSchema } from '@jsonforms/core';
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  type Component,
  type ComponentPublicInstance,
} from 'vue';
import type { DetailDraft, RowDetailState } from '@chobantonov/jsonforms-vue-renderer-common';
import CollectionDetailDialog from './CollectionDetailDialog.vue';
import TupleDetailDraft from './TupleDetailDraft.vue';
import RowDetailNativePanes from './RowDetailNativePanes.vue';

import type { RowDetailButtons } from './rowDetailButtons';

const props = defineProps<{
  state: RowDetailState;
  schema: JsonSchema;
  panes?: Component;
  buttons?: RowDetailButtons;
}>();
const actionButton = computed(() => props.buttons?.component ?? 'button');
const cancelButton = computed(
  () => props.buttons?.cancel ?? { type: 'button', class: 'jsonforms-detail-button' },
);
const applyButton = computed(
  () =>
    props.buttons?.apply ?? {
      type: 'button',
      class: 'jsonforms-detail-button',
      'data-primary': '',
    },
);
const frame = ref<HTMLElement>();
const compact = ref(false);
const visible = computed(() => props.state.visible.value);
const resizable = computed(() => visible.value && props.state.options.value?.resizable !== false);
const orientation = computed(() =>
  compact.value || props.state.options.value?.placement === 'bottom' ? 'bottom' : 'right',
);
const title = computed(() => {
  const index = (props.state.dialogIndex.value ?? props.state.selectedIndex.value ?? -1) + 1;
  const text = props.state.text;
  return index
    ? text('collection.rowDetails', 'Row {index} details', { index })
    : text('collection.details', 'Details');
});
const cancelLabel = computed(() => {
  const authored = props.state.options.value?.cancelLabel;
  return props.state.text(authored ?? 'composite.cancel', authored ?? 'Cancel');
});
const applyLabel = computed(() => {
  const authored = props.state.options.value?.okLabel;
  return props.state.text(authored ?? 'composite.apply', authored ?? 'Apply');
});
let observer: ResizeObserver | undefined;

function setDraft(value: Element | ComponentPublicInstance | null) {
  props.state.draft.value =
    value && 'resolve' in value && 'value' in value ? (value as unknown as DetailDraft) : undefined;
}
onMounted(() => {
  if (!frame.value || typeof ResizeObserver === 'undefined') return;
  observer = new ResizeObserver(([entry]) => {
    compact.value = entry.contentRect.width < 600;
  });
  observer.observe(frame.value);
});
onBeforeUnmount(() => observer?.disconnect());
</script>

<style src="./rowDetail.css"></style>
