<template>
  <div v-if="table.control.visible" ref="tableRoot" tabindex="-1" :class="styles.arrayList.root">
    <Space :class="styles.arrayList.toolbar" style="width: 100%; justify-content: space-between">
      <strong :class="styles.arrayList.title">{{ table.control.label }}</strong>
      <div class="jsonforms-detail-toolbar-actions">
        <ArrayPanelToggle :panel="table.panel" :label="table.control.label" />
        <RowDetailActions :buttons="detailButtons" :state="table.detail" />
        <Button
          type="primary"
          :class="styles.arrayList.addButton"
          v-bind="arrayAddButtonProps(table.translations, !table.canAdd, antdvProps('AddButton'))"
          @click="table.add"
        >
          <PlusOutlined />
        </Button>
      </div>
    </Space>
    <ArrayCollectionFeedback :control="table.control" :reveal="table.revealFirstError" />
    <ArrayPanelBody :panel="table.panel">
      <RowDetailFrame :buttons="detailButtons" :state="table.detail" :schema="table.control.schema">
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
              <RowDetailActions
                :buttons="detailButtons"
                :state="table.detail"
                :index="record.index"
              />
              <Button
                v-if="showSortButtons"
                size="small"
                :disabled="record.index === 0"
                :aria-label="table.translations.upAriaLabel"
                :title="table.translations.up"
                @click="table.moveUp(record.index)"
                ><UpOutlined
              /></Button>
              <Button
                v-if="showSortButtons"
                size="small"
                :disabled="record.index === table.dataLength - 1"
                :aria-label="table.translations.downAriaLabel"
                :title="table.translations.down"
                @click="table.moveDown(record.index)"
                ><DownOutlined
              /></Button>
              <Button
                v-if="table.editable"
                danger
                size="small"
                v-bind="
                  arrayRemoveButtonProps(
                    table.translations,
                    !table.removal.canRemove([record.index]),
                    antdvProps('RemoveButton'),
                  )
                "
                @click="table.remove(record.index, $event)"
                ><DeleteOutlined
              /></Button>
            </Space>
          </template>
          <template #emptyText>
            <Empty
              :class="styles.arrayList.noData"
              :image="Empty.PRESENTED_IMAGE_SIMPLE"
              :description="table.translations.noDataMessage"
            />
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
    <CollectionRemoveDialog :removal="table.removal" />
  </div>
</template>

<script setup lang="ts">
import ArrayCollectionFeedback from '../components/ArrayCollectionFeedback.vue';
import CollectionPager from '../components/CollectionPager.vue';
import CollectionRemoveDialog from '../components/CollectionRemoveDialog.vue';
import ArrayPanelToggle from '../components/ArrayPanelToggle.vue';
import {
  TableColumnResize,
  ArrayPanelBody,
  ExtendedDispatchCell as DispatchCell,
  RowDetailActions,
  RowDetailFrame,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  arrayCellDispatchProps,
  useArrayTableControl,
  arrayAddButtonProps,
  arrayRemoveButtonProps,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsArrayControl, type RendererProps } from '@jsonforms/vue';
import { detailButtons } from '../components/rowDetailButtons';
import { Button, Empty, Space, Table, theme, type TableColumnsType } from 'ant-design-vue';
import { computed, h, proxyRefs } from 'vue';
import { DeleteOutlined, DownOutlined, PlusOutlined, UpOutlined } from '@ant-design/icons-vue';
import { useAntdvProps, useControlAppliedOptions } from '../util';
import { useStyles } from '../styles';

const props = defineProps(rendererProps<ControlElement>());
const input = useJsonFormsArrayControl(props as RendererProps<ControlElement>);
const appliedOptions = useControlAppliedOptions(input);
const styles = useStyles(input.control.value.uischema);
const antdvProps = useAntdvProps(appliedOptions);
const model = useArrayTableControl(input, appliedOptions, () => props.schema);
const { tableRoot } = model;
const table = proxyRefs(model);
const { token } = theme.useToken();
const actionsKey = 'actions';
type TableRow = { index: number };

const rows = computed(() => table.visibleRows.map((index): TableRow => ({ index })));
const showSortButtons = computed(() => table.editable && appliedOptions.value.showSortButtons);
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
      const required = table.showRequiredMarker(column);
      return h('span', [
        title,
        required
          ? h(
              'span',
              {
                'aria-hidden': 'true',
                'data-jsonforms-required-column': '',
                style: { color: token.value.colorError },
              },
              '*',
            )
          : null,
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
      h(DispatchCell, {
        ...arrayCellDispatchProps(input.control, column, record.index),
        tableCellLabel: table.title(column),
      }),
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
