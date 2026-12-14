<template>
  <div v-if="control.visible" ref="tableRoot" :class="styles.arrayList.root">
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
                  <DispatchCell v-bind="arrayDispatchProps(input.control, column, index)" />
                </TableCell>
                <TableCell
                  v-if="hasActions"
                  class="jsonforms-shadcn-array-actions-column"
                  @click.stop
                >
                  <div class="jsonforms-shadcn-array-actions">
                    <RowDetailActions :state="detail" :index="index" />
                    <template v-if="control.enabled">
                      <Button
                        v-if="appliedOptions.showSortButtons"
                        type="button"
                        variant="outline"
                        size="icon-xs"
                        :disabled="index === 0"
                        aria-label="Move up"
                        title="Move up"
                        @click="moveUp(index)"
                      >
                        <ChevronUpIcon aria-hidden="true" />
                      </Button>
                      <Button
                        v-if="appliedOptions.showSortButtons"
                        type="button"
                        variant="outline"
                        size="icon-xs"
                        :disabled="index === dataLength - 1"
                        aria-label="Move down"
                        title="Move down"
                        @click="moveDown(index)"
                      >
                        <ChevronDownIcon aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon-xs"
                        :disabled="!canRemove"
                        :aria-label="`Remove item ${index + 1}`"
                        :title="`Remove item ${index + 1}`"
                        v-bind="shadcnProps('RemoveButton')"
                        @click="remove(index)"
                      >
                        <Trash2Icon aria-hidden="true" />
                      </Button>
                    </template>
                  </div>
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
  tableColumns,
  useArrayPanelState,
  useRowDetails,
  useTableColumnWidths,
  useArrayTablePages,
  type TableColumn,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { createDefaultValue, type ControlElement } from '@jsonforms/core';
import {
  DispatchCell,
  rendererProps,
  useJsonFormsArrayControl,
  type RendererProps,
} from '@jsonforms/vue';
import { ChevronDownIcon, ChevronUpIcon, PlusIcon, Trash2Icon } from '@lucide/vue';
import startCase from 'lodash/startCase';
import { computed, ref } from 'vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@jsonforms-vue-shadcn-ui/table';
import { isControlEditable, useShadcnProps, useControlAppliedOptions } from '../util';
import { useStyles } from '../styles';
import { arrayDispatchProps } from './common';
import RowDetailSplitter from './RowDetailSplitter.vue';

const headerComponents = { header: TableHeader, row: TableRow, head: TableHead };
const props = defineProps(rendererProps<ControlElement>());
const input = useJsonFormsArrayControl(props as RendererProps<ControlElement>);
const appliedOptions = useControlAppliedOptions(input);
const styles = useStyles(input.control.value.uischema);
const shadcnProps = useShadcnProps(appliedOptions);
const control = computed(() => input.control.value);
const tableRoot = ref<HTMLElement>();
const panel = useArrayPanelState(control);
const detail = useRowDetails(control);
const hasActions = computed(() => control.value.enabled || !!detail.options.value);
const isCurrentRow = (index: number) =>
  detail.visible.value && detail.selectedIndex.value === index;
const {
  visibleRows,
  pagerProps,
  goToPage,
  changePageSize,
  revealIssue,
  addAndReveal,
  revealFirstError,
} = useArrayTablePages(
  control,
  () => tableRoot.value,
  (index, trigger) => detail.select(index, true, trigger),
  panel.expand,
);
const items = computed(() => (Array.isArray(control.value.data) ? control.value.data : []));
const dataLength = computed(() => items.value.length);
const columns = computed(() => tableColumns(control.value.schema, appliedOptions.value.columnDefs));
const actionWidth = computed(
  () =>
    (control.value.enabled ? (appliedOptions.value.showSortButtons ? 144 : 64) : 0) +
    (detail.options.value ? 130 : 0),
);
const columnWidths = useTableColumnWidths(
  () => columns.value,
  () => actionWidth.value,
);
const canAdd = computed(
  () =>
    isControlEditable(control.value) &&
    (!appliedOptions.value.restrict ||
      control.value.arraySchema?.maxItems === undefined ||
      dataLength.value < control.value.arraySchema.maxItems),
);
const canRemove = computed(
  () =>
    isControlEditable(control.value) &&
    (!appliedOptions.value.restrict ||
      control.value.arraySchema?.minItems === undefined ||
      dataLength.value > control.value.arraySchema.minItems),
);
const title = (column: TableColumn) =>
  column.headerName ??
  control.value.schema.properties?.[column.field]?.title ??
  (column.field ? startCase(column.field) : (control.value.schema.title ?? 'Value'));

const add = () => {
  if (!canAdd.value) return;
  void addAndReveal(
    input.addItem(
      control.value.path,
      createDefaultValue(control.value.schema, control.value.rootSchema),
    ),
  );
};
const remove = (index: number) =>
  detail.mutate(index, (target) => input.removeItems?.(control.value.path, [target])());
const moveUp = (index: number) =>
  detail.mutate(index, (target) => input.moveUp?.(control.value.path, target)());
const moveDown = (index: number) =>
  detail.mutate(index, (target) => input.moveDown?.(control.value.path, target)());
</script>
