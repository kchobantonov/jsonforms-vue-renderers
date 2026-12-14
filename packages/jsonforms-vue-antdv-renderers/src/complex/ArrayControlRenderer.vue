<template>
  <div v-if="table.control.visible" ref="tableRoot" tabindex="-1" :class="styles.arrayList.root">
    <Space :class="styles.arrayList.toolbar" style="width: 100%; justify-content: space-between">
      <strong :class="styles.arrayList.title">{{ table.control.label }}</strong>
      <div class="jsonforms-detail-toolbar-actions">
        <ArrayPanelToggle :panel="table.panel" :label="table.control.label" />
        <RowDetailActions :state="table.detail" />
        <Button
          type="primary"
          :class="styles.arrayList.addButton"
          :disabled="!table.canAdd"
          aria-label="Add item"
          title="Add item"
          v-bind="antdvProps('AddButton')"
          @click="table.add"
        >
          <PlusOutlined />
        </Button>
      </div>
    </Space>
    <CollectionFeedback :control="table.control" :reveal="table.revealFirstError">
      <template #reveal="{ label, reveal }">
        <Button type="link" size="small" @click="reveal">{{ label }}</Button>
      </template>
    </CollectionFeedback>
    <ArrayPanelBody :panel="table.panel">
      <RowDetailFrame :state="table.detail" :schema="table.control.schema">
        <Table
          v-bind="antdvProps('Table')"
          class="jsonforms-antdv-array-table"
          :style="tableStyle"
          :columns="columns"
          :data-source="rows"
          :custom-row="rowAttributes"
          :row-class-name="styles.arrayList.item"
          :pagination="false"
          :show-header="columns.length > 0"
          :table-layout="table.columnWidths.fixed.value ? 'fixed' : 'auto'"
          :scroll="scroll"
          row-key="index"
          size="small"
          bordered
        >
          <template #bodyCell="{ column, record }">
            <Space v-if="column.key === actionsKey" size="small">
              <RowDetailActions :state="table.detail" :index="record.index" />
              <Button
                v-if="showSortButtons"
                size="small"
                :disabled="record.index === 0"
                aria-label="Move up"
                title="Move up"
                @click="table.moveUp(record.index)"
                ><UpOutlined
              /></Button>
              <Button
                v-if="showSortButtons"
                size="small"
                :disabled="record.index === table.dataLength - 1"
                aria-label="Move down"
                title="Move down"
                @click="table.moveDown(record.index)"
                ><DownOutlined
              /></Button>
              <Button
                v-if="table.control.enabled"
                danger
                size="small"
                :disabled="!table.canRemove"
                :aria-label="`Remove item ${record.index + 1}`"
                :title="`Remove item ${record.index + 1}`"
                v-bind="antdvProps('RemoveButton')"
                @click="table.remove(record.index, $event)"
                ><DeleteOutlined
              /></Button>
            </Space>
          </template>
          <template #emptyText>
            <Empty :class="styles.arrayList.noData" :image="Empty.PRESENTED_IMAGE_SIMPLE" />
          </template>
        </Table>
        <CollectionPager
          v-bind="table.pagerProps"
          @page="table.goToPage"
          @size="table.changePageSize"
          @issue="table.revealIssue"
        />
      </RowDetailFrame>
    </ArrayPanelBody>
    <Modal
      :open="table.removal.isConfirming.value"
      :get-container="false"
      :title="table.removal.confirmation.value.title"
      :ok-text="table.removal.confirmation.value.accept"
      :cancel-text="table.removal.confirmation.value.cancel"
      :ok-button-props="{ danger: true }"
      :focus-trigger-after-close="false"
      :after-close="() => table.removal.restoreFocus()"
      @ok="table.removal.confirmRemoval"
      @cancel="table.removal.cancelRemoval"
    >
      {{ table.removal.confirmation.value.message }}
    </Modal>
  </div>
</template>

<script setup lang="ts">
import ArrayPanelToggle from '../components/ArrayPanelToggle.vue';
import {
  AdditionalPropertiesPager as CollectionPager,
  TableColumnResize,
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
import { Button, Empty, Modal, Space, Table, theme, type TableColumnsType } from 'ant-design-vue';
import { computed, h, proxyRefs } from 'vue';
import { DeleteOutlined, DownOutlined, PlusOutlined, UpOutlined } from '@ant-design/icons-vue';
import { useAntdvProps, useControlAppliedOptions } from '../util';
import { useStyles } from '../styles';

const props = defineProps(rendererProps<ControlElement>());
const input = useJsonFormsArrayControl(props as RendererProps<ControlElement>);
const appliedOptions = useControlAppliedOptions(input);
const styles = useStyles(input.control.value.uischema);
const antdvProps = useAntdvProps(appliedOptions);
const model = useArrayTableControl(input, appliedOptions);
const { tableRoot } = model;
const table = proxyRefs(model);
const { token } = theme.useToken();
const actionsKey = 'actions';
type TableRow = { index: number };

const rows = computed(() => table.visibleRows.map((index): TableRow => ({ index })));
const showSortButtons = computed(
  () => table.control.enabled && appliedOptions.value.showSortButtons,
);
const width = computed(() => table.columnWidths.tableStyle.value?.width);
const tableStyle = computed(() => ({ width: width.value, maxWidth: '100%' }));
const scroll = computed(() => ({ x: width.value ?? 'max-content' }));
const columns = computed<TableColumnsType<TableRow>>(() => {
  const fields: TableColumnsType<TableRow> = table.columns.map((column) => ({
    key: `field:${column.field}`,
    width: table.columnWidths.fixed.value ? table.columnWidths.width(column) : undefined,
    customHeaderCell: () => ({
      'data-table-column': column.field,
      class: 'jsonforms-table-column-heading',
      scope: 'col',
    }),
    customCell: () => ({
      class: { 'jsonforms-table-fixed-cell': table.columnWidths.fixed.value },
    }),
    title: () => {
      const title = table.title(column);
      const required = table.control.schema.required?.includes(column.field);
      return h('span', [
        title,
        required ? h('span', { style: { color: token.value.colorError } }, '*') : null,
        h(TableColumnResize, {
          column,
          title,
          onResize: (width, element) => {
            table.columnWidths.resize(column, width, element);
          },
        }),
      ]);
    },
    customRender: ({ record }) =>
      h(DispatchCell, arrayCellDispatchProps(input.control, column, record.index)),
  }));
  if (table.hasActions) {
    fields.push({
      key: actionsKey,
      width: table.columnWidths.fixed.value ? table.actionWidth : undefined,
      align: 'center',
      customCell: () => ({
        onClick: (event: MouseEvent) => event.stopPropagation(),
      }),
    });
  }
  return fields;
});

function rowAttributes({ index }: TableRow) {
  return {
    'data-array-table-row': index,
    'aria-current': table.isCurrentRow(index) ? 'true' : undefined,
    tabindex: -1,
    onClick: () => {
      if (table.detail.isPanel.value) void table.detail.select(index);
    },
  };
}
</script>
