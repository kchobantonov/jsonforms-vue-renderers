<template>
  <div ref="frame" class="jsonforms-list-detail-panes" :data-stacked="stacked ? '' : undefined">
    <component
      :is="panes ?? RowDetailNativePanes"
      visible
      orientation="right"
      :resizable="!stacked"
      :stacked="stacked"
      :label="label"
      :container="frame"
      :initial-size="35"
      :min-size="20"
      :max-size="65"
    >
      <slot />
      <template #details>
        <div class="jsonforms-list-detail-editor">
          <slot name="details">
            <ListItemDetail
              v-if="itemDetail"
              v-bind="itemDetail"
              :class="detailClass"
              :validation-summary="validationSummary"
            />
          </slot>
        </div>
      </template>
    </component>
  </div>
</template>

<script setup lang="ts">
import { getTranslator } from '@jsonforms/core';
import { useJsonForms } from '@jsonforms/vue';
import { computed, ref, type Component } from 'vue';
import ListItemDetail from './ListItemDetail.vue';
import RowDetailNativePanes from './RowDetailNativePanes.vue';
import { usePaneStacking } from '../util/useSplitPanePair';

defineProps<{
  panes?: Component;
  itemDetail?: Pick<
    InstanceType<typeof ListItemDetail>['$props'],
    'control' | 'index' | 'schema' | 'layout'
  >;
  detailClass?: string;
  validationSummary?: Component;
}>();
const form = useJsonForms();
const label = computed(() => {
  const fallback = 'Resize list and details';
  return getTranslator()({ jsonforms: form })('collection.resizeListDetails', fallback) ?? fallback;
});
const frame = ref<HTMLElement>();
const stacked = usePaneStacking(frame, (width) => width < 560);
</script>

<style>
.jsonforms-list-detail-panes {
  display: flex;
  min-inline-size: 0;
}
.jsonforms-list-detail-panes[data-stacked] {
  display: block;
}
.jsonforms-list-detail-editor {
  flex: 1 1 0;
  min-inline-size: 0;
  padding-inline-start: var(--jsonforms-list-detail-gap, 0.75rem);
}
.jsonforms-list-detail-panes[data-stacked] .jsonforms-list-detail-editor {
  padding-inline-start: 0;
  padding-block-start: var(--jsonforms-list-detail-gap, 0.75rem);
}
</style>
