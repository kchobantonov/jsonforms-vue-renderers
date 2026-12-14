<template>
  <div v-if="control.visible" ref="tableRoot" tabindex="-1" :class="styles.arrayList.root">
    <div :class="styles.arrayList.toolbar">
      <strong :class="styles.arrayList.title">{{ control.label }}</strong>
      <div class="jsonforms-detail-toolbar-actions">
        <ArrayPanelToggle :panel="panel" :label="control.label" />
        <RowDetailActions :state="detail" />
        <Button
          type="button"
          size="icon"
          :disabled="!canAdd"
          aria-label="Add item"
          title="Add item"
          v-bind="shadcnProps('AddButton')"
          @click="add"
        >
          <PlusIcon aria-hidden="true" />
        </Button>
      </div>
    </div>
    <CollectionFeedback :control="control" :reveal="revealFirstError">
      <template #reveal="{ label, reveal }">
        <Button variant="ghost" type="button" @click="reveal">{{ label }}</Button>
      </template>
    </CollectionFeedback>
    <ArrayPanelBody :panel="panel">
      <RowDetailFrame :state="detail" :schema="control.schema" :panes="RowDetailSplitter">
        <div class="jsonforms-shadcn-array-table-wrap">
          <Table class="jsonforms-shadcn-array-table" :style="columnWidths.tableStyle.value">
            <ArrayTableHeader
              :columns="columns"
              :widths="columnWidths"
              :action-width="actionWidth"
              :title="title"
              :editable="hasActions"
              actions-class="jsonforms-shadcn-array-actions-column"
              :required-fields="control.schema.required"
              required-class="jsonforms-shadcn-array-required"
              :components="headerComponents"
            />
            <TableBody>
              <TableRow
                v-for="index in visibleRows"
                :data-array-table-row="index"
                :aria-current="isCurrentRow(index) ? 'true' : undefined"
                tabindex="-1"
                @click="detail.isPanel.value && detail.select(index)"
                :key="control.path + '-' + index"
                :class="styles.arrayList.item"
              >
                <TableCell
                  v-for="column in columns"
                  :key="control.path + '-' + index + '-' + column.field"
                  :class="{ 'jsonforms-table-fixed-cell': columnWidths.fixed.value }"
                >
                  <DispatchCell v-bind="arrayCellDispatchProps(input.control, column, index)" />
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
              <TableRow v-if="dataLength === 0">
                <TableCell
                  :colspan="Math.max(1, columns.length + (hasActions ? 1 : 0))"
                  :class="styles.arrayList.noData"
                >
                  No data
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
    <Dialog :open="removal.isConfirming.value" @update:open="!$event && removal.cancelRemoval()">
      <DialogContent @close-auto-focus="removal.restoreFocus">
        <DialogHeader>
          <DialogTitle>{{ removal.confirmation.value.title }}</DialogTitle>
          <DialogDescription>{{ removal.confirmation.value.message }}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" @click="removal.cancelRemoval">
            {{ removal.confirmation.value.cancel }}
          </Button>
          <Button type="button" variant="destructive" @click="removal.confirmRemoval">
            {{ removal.confirmation.value.accept }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import ArrayPanelToggle from '../components/ArrayPanelToggle.vue';
import {
  AdditionalPropertiesPager as CollectionPager,
  ArrayTableHeader,
  ArrayPanelBody,
  CollectionFeedback,
  RowDetailActions,
  RowDetailFrame,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  arrayCellDispatchProps,
  useArrayTableControl,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import {
  DispatchCell,
  rendererProps,
  useJsonFormsArrayControl,
  type RendererProps,
} from '@jsonforms/vue';
import { PlusIcon } from '@lucide/vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@jsonforms-vue-shadcn-ui/dialog';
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

const headerComponents = { header: TableHeader, row: TableRow, head: TableHead };
const props = defineProps(rendererProps<ControlElement>());
const input = useJsonFormsArrayControl(props as RendererProps<ControlElement>);
const appliedOptions = useControlAppliedOptions(input);
const styles = useStyles(input.control.value.uischema);
const shadcnProps = useShadcnProps(appliedOptions);
const table = useArrayTableControl(input, appliedOptions);
const {
  control,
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
} = table;
</script>
