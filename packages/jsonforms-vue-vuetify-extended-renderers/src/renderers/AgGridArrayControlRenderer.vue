<template>
  <v-card
    v-if="control.visible"
    :class="styles.arrayList.root"
    elevation="0"
    v-bind="vuetifyProps('v-card')"
  >
    <ArrayTableToolbar
      v-bind="{
        label: computedLabel,
        panel: grid.panel,
        detail: grid.detail,
        canAdd: grid.canAdd,
        vuetifyProps,
      }"
      :buttons="detailButtons"
      :styles="styles.arrayList"
      :translations="control.translations"
      :add-icon="icons.current.value.itemAdd"
      @add="grid.addButtonClick"
    >
      <v-tooltip location="bottom">
        <template v-slot:activator="{ props }">
          <v-btn
            v-bind="props"
            icon
            variant="text"
            elevation="0"
            small
            :aria-label="control.translations.removeAriaLabel"
            :class="styles.arrayList.itemDelete"
            :disabled="!grid.removal.canRemoveSelected.value"
            @click="grid.requestRowRemoval"
          >
            <v-icon class="notranslate">{{ icons.current.value.itemDelete }}</v-icon>
          </v-btn>
        </template>
        {{ control.translations.removeTooltip }}
      </v-tooltip>
    </ArrayTableToolbar>

    <v-card-text v-bind="vuetifyProps('v-card-text')">
      <VAlert v-if="grid.addedHidden" type="info" variant="tonal" density="compact" role="status">
        {{ grid.t('collection.addedHidden', 'The new item is hidden by the current filter.') }}
        <template #append>
          <VBtn variant="text" @click="grid.revealFilteredAddition">
            {{ grid.t('collection.clearFilters', 'Clear filters') }}
          </VBtn>
        </template>
      </VAlert>
      <TableDetailFrame
        :control="control"
        :panel="grid.panel"
        :detail="grid.detail"
        :reveal="grid.revealFirstError"
      >
        <div ref="gridHost" tabindex="-1">
          <v-ag-grid
            @pagination-changed="grid.syncPage($event.api)"
            @model-updated="grid.modelUpdated($event.api)"
            @viewport-changed="grid.highlight"
            @cell-clicked="grid.selectGridRow"
            :rowData="grid.gridRows"
            v-bind="vuetifyGridOptions"
            :rowSelection="grid.rowSelection"
            @grid-ready="grid.onGridReady"
            @selection-changed="grid.onSelectionChanged"
            @filter-changed="grid.onFilterChanged"
            @sort-changed="grid.onSortChanged"
            @row-drag-end="grid.onRowDragEnd"
            :style="{
              width: appliedOptions.gridWidth || '100%',
              height: appliedOptions.gridHeight || '400px',
            }"
          >
          </v-ag-grid>
        </div>
        <CollectionPager
          v-bind="grid.pagerProps"
          @page="grid.goToPage"
          @size="grid.changePageSize"
          @issue="grid.revealIssue"
        />
      </TableDetailFrame>
    </v-card-text>
    <VDialog
      :model-value="grid.removal.isConfirming.value"
      :aria-label="grid.removeTitle"
      max-width="600"
      @update:model-value="(open) => !open && grid.removal.cancelRemoval()"
      @after-leave="grid.restoreRemovalFocus"
    >
      <VCard>
        <VCardTitle>{{ grid.removeTitle }}</VCardTitle>
        <VCardText>{{
          grid.t('confirm.delete.message', 'The selected rows will be removed.')
        }}</VCardText>
        <VCardActions>
          <VSpacer />
          <VBtn variant="text" autofocus @click="grid.removal.cancelRemoval">{{
            grid.t('confirm.decline', 'Cancel')
          }}</VBtn>
          <VBtn variant="text" @click="grid.removal.confirmRemoval">{{
            grid.t('confirm.accept', 'Confirm')
          }}</VBtn>
        </VCardActions>
      </VCard>
    </VDialog>
  </v-card>
</template>

<script lang="ts" setup>
import { useGridArrayControl } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsArrayControl } from '@jsonforms/vue';
import { computed, proxyRefs } from 'vue';
import ArrayTableToolbar from '../components/ArrayTableToolbar.vue';
import CollectionPager from '../components/CollectionPager.vue';
import TableDetailFrame from '../components/TableDetailFrame.vue';
import VAgGrid from '../components/VAgGrid/VAgGrid.vue';
import { detailButtons } from '../components/rowDetailButtons';
import { useIcons } from '../icons';
import { useVuetifyArrayControl } from '../util/controlFeedback';
import {
  VAlert,
  VBtn,
  VCard,
  VCardActions,
  VCardText,
  VCardTitle,
  VDialog,
  VIcon,
  VSpacer,
  VTooltip,
} from 'vuetify/components';

const props = defineProps(rendererProps<ControlElement>());
const icons = useIcons();
const input = useVuetifyArrayControl(useJsonFormsArrayControl(props));
const { control, appliedOptions, computedLabel, styles, vuetifyProps } = input;
const binding = useGridArrayControl(props, input, detailButtons, () => vuetifyProps('v-ag-grid'));
const { gridHost } = binding;
const grid = proxyRefs(binding);

const vuetifyGridOptions = computed(() => {
  const { theme, ...options } = grid.gridOptions;
  return { ...options, theme: typeof theme === 'string' ? theme : undefined };
});
</script>
