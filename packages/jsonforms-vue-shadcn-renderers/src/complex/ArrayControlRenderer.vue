<template>
  <div v-if="control.visible" ref="tableRoot" tabindex="-1" :class="styles.arrayList.root">
    <div :class="styles.arrayList.toolbar">
      <strong :class="styles.arrayList.title">{{ control.label }}</strong>
      <div class="jsonforms-detail-toolbar-actions">
        <ArrayPanelToggle :panel="panel" :label="control.label" />
        <RowDetailActions :buttons="detailButtons" :state="detail" />
        <Button
          type="button"
          size="icon"
          v-bind="arrayAddButtonProps(translations, !canAdd, shadcnProps('AddButton'))"
          @click="add"
        >
          <PlusIcon aria-hidden="true" />
        </Button>
      </div>
    </div>
    <ArrayCollectionFeedback :control="control" :reveal="revealFirstError" />
    <ArrayPanelBody :panel="panel">
      <RowDetailFrame :state="detail" :schema="control.schema" v-bind="detailFrame">
        <div class="jsonforms-shadcn-array-table-wrap">
          <Table class="jsonforms-shadcn-array-table" :style="columnWidths.tableStyle.value">
            <ArrayTableHeader
              :columns="columns"
              :widths="columnWidths"
              :action-width="actionWidth"
              :title="title"
              :editable="hasActions"
              actions-class="jsonforms-shadcn-array-actions-column"
              :show-required-marker="showRequiredMarker"
              required-class="jsonforms-shadcn-array-required"
              :components="headerComponents"
            />
            <TableBody>
              <TableRow
                v-for="(index, position) in visibleRows"
                :data-array-table-row="index"
                :data-array-table-last-row="position === visibleRows.length - 1 || undefined"
                :aria-current="isCurrentRow(index) || undefined"
                tabindex="-1"
                @click="selectForPanel(index)"
                :key="control.path + '-' + index"
                :class="styles.arrayList.item"
              >
                <TableCell
                  v-for="column in columns"
                  :key="control.path + '-' + index + '-' + column.field"
                  :class="{ 'jsonforms-table-fixed-cell': columnWidths.fixed.value }"
                >
                  <DispatchCell
                    v-bind="arrayCellDispatchProps(input.control, column, index)"
                    :table-cell-label="title(column)"
                  />
                </TableCell>
                <TableCell
                  v-if="hasActions"
                  class="jsonforms-shadcn-array-actions-column"
                  @click.stop
                >
                  <ArrayTableRowActions
                    :table="table"
                    :index="index"
                    :show-sort-buttons="!!appliedOptions.showSortButtons"
                    :remove-button-props="shadcnProps('RemoveButton')"
                  />
                </TableCell>
              </TableRow>
              <TableRow v-if="dataLength === 0" data-array-table-last-row>
                <TableCell :colspan="columnSpan" :class="styles.arrayList.noData">
                  {{ translations.noDataMessage }}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
        <CollectionPager
          v-bind="pagerProps"
          @page="goToPage"
          @size="changePageSize"
          @issue="revealIssue"
        />
      </RowDetailFrame>
    </ArrayPanelBody>
    <CollectionRemoveDialog :removal="removal" />
  </div>
</template>

<script setup lang="ts">
import ArrayCollectionFeedback from '../components/ArrayCollectionFeedback.vue';
import CollectionPager from '../components/CollectionPager.vue';
import CollectionRemoveDialog from '../components/CollectionRemoveDialog.vue';
import ArrayPanelToggle from '../components/ArrayPanelToggle.vue';
import {
  ArrayTableHeader,
  ArrayPanelBody,
  ExtendedDispatchCell as DispatchCell,
  RowDetailActions,
  RowDetailFrame,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  arrayAddButtonProps,
  arrayCellDispatchProps,
  useArrayTableControl,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsArrayControl, type RendererProps } from '@jsonforms/vue';
import { PlusIcon } from '@lucide/vue';
import { computed } from 'vue';
import { detailButtons } from '../components/rowDetailButtons';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@jsonforms-vue-shadcn-ui/table';
import { useShadcnProps, useControlAppliedOptions } from '../util';
import { useStyles } from '../styles';
import ArrayTableRowActions from './components/ArrayTableRowActions.vue';
import RowDetailSplitter from './RowDetailSplitter.vue';

const detailFrame = { buttons: detailButtons, panes: RowDetailSplitter };
const headerComponents = { header: TableHeader, row: TableRow, head: TableHead };
const props = defineProps(rendererProps<ControlElement>());
const input = useJsonFormsArrayControl(props as RendererProps<ControlElement>);
const appliedOptions = useControlAppliedOptions(input);
const styles = useStyles(input.control.value.uischema);
const shadcnProps = useShadcnProps(appliedOptions);
const table = useArrayTableControl(input, appliedOptions, () => props.schema);
const {
  control,
  translations,
  tableRoot,
  panel,
  detail,
  hasActions,
  isCurrentRow,
  visibleRows,
  pagerProps,
  goToPage,
  changePageSize,
  revealIssue,
  revealFirstError,
  dataLength,
  columns,
  actionWidth,
  columnWidths,
  canAdd,
  add,
  removal,
  title,
  showRequiredMarker,
} = table;
const columnSpan = computed(() => Math.max(1, columns.value.length + Number(hasActions.value)));

function selectForPanel(index: number) {
  if (detail.isPanel.value) void detail.select(index);
}
</script>
