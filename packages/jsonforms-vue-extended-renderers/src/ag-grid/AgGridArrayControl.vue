<template>
  <div v-if="control.visible" :class="styles.arrayList.root">
    <div :class="styles.arrayList.toolbar">
      <strong :class="styles.arrayList.title">{{ control.label }}</strong>
      <div class="jsonforms-detail-toolbar-actions">
        <component :is="presentation.Toggle" :panel="grid.panel" :label="control.label" />
        <RowDetailActions :buttons="buttons" :state="grid.detail" />
        <component
          :is="buttons.component"
          :class="styles.arrayList.addButton"
          v-bind="
            arrayAddButtonProps(translations, !grid.canAdd, {
              ...presentation.addButtonProps,
              ...buttonOptions('AddButton'),
            })
          "
          @click="grid.addButtonClick"
        >
          <component :is="presentation.AddIcon" aria-hidden="true" />
        </component>
        <component
          :is="buttons.component"
          :class="styles.arrayList.itemDelete"
          v-bind="
            arrayRemoveButtonProps(translations, !grid.removal.canRemoveSelected.value, {
              ...presentation.removeButtonProps,
              ...buttonOptions('RemoveButton'),
            })
          "
          @click="grid.requestRowRemoval"
        >
          <component :is="presentation.RemoveIcon" aria-hidden="true" />
        </component>
      </div>
    </div>
    <component :is="presentation.Feedback" :control="control" :reveal="grid.revealFirstError" />
    <ArrayPanelBody :panel="grid.panel">
      <RowDetailFrame
        :state="grid.detail"
        :schema="control.schema"
        :buttons="buttons"
        :panes="presentation.DetailPanes"
      >
        <component :is="presentation.Alert" v-if="grid.addedHidden" :message="hiddenMessage">
          <component
            :is="buttons.component"
            v-bind="buttons.cancel"
            @click="grid.revealFilteredAddition"
          >
            {{ grid.t('collection.clearFilters', 'Clear filters') }}
          </component>
        </component>
        <div ref="gridHost" class="jsonforms-ag-grid" tabindex="-1">
          <Suspense>
            <AsyncAgGridVue
              v-if="rtl !== undefined"
              v-bind="grid.gridOptions"
              :enable-rtl="grid.gridOptions.enableRtl ?? rtl"
              :row-data="grid.gridRows"
              :row-selection="grid.rowSelection"
              :style="surfaceStyle"
              @pagination-changed="grid.syncPage($event.api)"
              @model-updated="grid.modelUpdated($event.api)"
              @viewport-changed="grid.highlight"
              @cell-clicked="grid.selectGridRow"
              @grid-ready="grid.onGridReady"
              @selection-changed="grid.onSelectionChanged"
              @filter-changed="grid.onFilterChanged"
              @sort-changed="grid.onSortChanged"
              @row-drag-end="grid.onRowDragEnd"
            />
            <template #fallback>
              <div :style="surfaceStyle" role="status">
                {{ grid.t('collection.loadingGrid', 'Loading grid…') }}
              </div>
            </template>
          </Suspense>
        </div>
        <component
          :is="presentation.Pager"
          v-bind="grid.pagerProps"
          @page="grid.goToPage"
          @size="grid.changePageSize"
          @issue="grid.revealIssue"
        />
      </RowDetailFrame>
    </ArrayPanelBody>
    <component :is="presentation.RemoveDialog" :removal="removeDialog" />
  </div>
</template>

<script setup lang="ts">
import {
  arrayAddButtonProps,
  arrayRemoveButtonProps,
  useArrayTranslations,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsArrayControl } from '@jsonforms/vue';
import { computed, proxyRefs, ref, watchEffect, type PropType } from 'vue';
import ArrayPanelBody from '../components/ArrayPanelBody.vue';
import RowDetailActions from '../components/RowDetailActions.vue';
import RowDetailFrame from '../components/RowDetailFrame.vue';
import { AsyncAgGridVue } from './AgGridVue';
import type { GridPresentation } from './gridPresentation';
import { useGridArrayControl } from './useGridArrayControl';

const props = defineProps({
  ...rendererProps<ControlElement>(),
  presentation: { type: Object as PropType<GridPresentation>, required: true },
});
const input = useJsonFormsArrayControl(props);
const { control } = input;
const translations = useArrayTranslations(control);
const { buttons } = props.presentation;
const {
  appliedOptions,
  buttonOptions,
  gridOptions: frameworkGridOptions,
  styles,
  colors,
} = props.presentation.usePresentation(input);
const binding = useGridArrayControl(
  props,
  { ...input, appliedOptions },
  buttons,
  frameworkGridOptions,
);
const { gridHost } = binding;
const grid = proxyRefs(binding);

const hiddenMessage = computed(() =>
  grid.t('collection.addedHidden', 'The new item is hidden by the current filter.'),
);
const surfaceStyle = computed(() => ({
  ...(grid.gridOptions.theme ? {} : colors.value),
  width: dimension(appliedOptions.value.gridWidth, '100%'),
  height: dimension(appliedOptions.value.gridHeight, '400px'),
}));
function dimension(value: unknown, fallback: string) {
  return typeof value === 'string' || typeof value === 'number' ? value : fallback;
}
const removeDialog = {
  ...grid.removal,
  restoreFocus: grid.restoreRemovalFocus,
  confirmation: computed(() => ({
    ...grid.removal.confirmation.value,
    title: grid.removeTitle,
    message: grid.t('confirm.delete.message', 'The selected rows will be removed.'),
  })),
};

const rtl = ref<boolean>();
watchEffect((onCleanup) => {
  const container = gridHost.value;
  if (!container) return;
  const update = () => (rtl.value = getComputedStyle(container).direction === 'rtl');
  update();
  const observer = new MutationObserver(update);
  for (let node: Element | null = container; node;) {
    observer.observe(node, { attributeFilter: ['dir'] });
    const root = node.getRootNode();
    node = node.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
  }
  onCleanup(() => observer.disconnect());
});
</script>

<style>
.jsonforms-ag-grid {
  min-inline-size: 0;
}

.jsonforms-ag-grid .jsonforms-detail-current-row {
  outline: 1px solid var(--ag-accent-color);
  outline-offset: -1px;
}
</style>
