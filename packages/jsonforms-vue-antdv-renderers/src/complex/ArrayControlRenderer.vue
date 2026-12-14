<template>
  <div v-if="control.visible" ref="tableRoot" :class="styles.arrayList.root">
    <Space :class="styles.arrayList.toolbar" style="width: 100%; justify-content: space-between">
      <strong :class="styles.arrayList.title">{{ control.label }}</strong>
      <div class="jsonforms-detail-toolbar-actions">
        <ArrayPanelToggle :panel="panel" :label="control.label" />
        <RowDetailActions :state="detail" />
        <Button
          type="primary"
          :class="styles.arrayList.addButton"
          :disabled="!canAdd"
          aria-label="Add item"
          title="Add item"
          v-bind="antdvProps('AddButton')"
          @click="add"
        >
          <PlusOutlined />
        </Button>
      </div>
    </Space>
    <CollectionFeedback :control="control" :reveal="revealFirstError">
      <template #reveal="{ label, reveal }">
        <Button type="link" size="small" @click="reveal">{{ label }}</Button>
      </template>
    </CollectionFeedback>
    <ArrayPanelBody :panel="panel">
      <RowDetailFrame :state="detail" :schema="control.schema">
        <div class="jsonforms-antdv-array-table-wrap">
          <table
            class="jsonforms-antdv-array-table"
            :style="columnWidths.tableStyle.value"
            v-bind="antdvProps('Table')"
          >
            <ArrayTableHeader
              :columns="columns"
              :widths="columnWidths"
              :action-width="actionWidth"
              :title="title"
              :editable="hasActions"
              actions-class="jsonforms-antdv-array-actions-column"
              :required-fields="control.schema.required"
              required-class="jsonforms-antdv-array-required"
            />
            <tbody>
              <tr
                v-for="index in visibleRows"
                :data-array-table-row="index"
                :aria-current="isCurrentRow(index) ? 'true' : undefined"
                tabindex="-1"
                @click="detail.isPanel.value && detail.select(index)"
                :key="control.path + '-' + index"
                :class="styles.arrayList.item"
              >
                <td
                  v-for="column in columns"
                  :key="control.path + '-' + index + '-' + column.field"
                  :class="{ 'jsonforms-table-fixed-cell': columnWidths.fixed.value }"
                >
                  <DispatchCell v-bind="arrayDispatchProps(input.control, column, index)" />
                </td>
                <td v-if="hasActions" class="jsonforms-antdv-array-actions-column" @click.stop>
                  <Space size="small">
                    <RowDetailActions :state="detail" :index="index" />
                    <template v-if="control.enabled">
                      <Button
                        v-if="appliedOptions.showSortButtons"
                        size="small"
                        :disabled="index === 0"
                        aria-label="Move up"
                        title="Move up"
                        @click="moveUp(index)"
                        ><UpOutlined
                      /></Button>
                      <Button
                        v-if="appliedOptions.showSortButtons"
                        size="small"
                        :disabled="index === dataLength - 1"
                        aria-label="Move down"
                        title="Move down"
                        @click="moveDown(index)"
                        ><DownOutlined
                      /></Button>
                      <Button
                        danger
                        size="small"
                        :disabled="!canRemove"
                        :aria-label="`Remove item ${index + 1}`"
                        :title="`Remove item ${index + 1}`"
                        v-bind="antdvProps('RemoveButton')"
                        @click="remove(index)"
                        ><DeleteOutlined
                      /></Button>
                    </template>
                  </Space>
                </td>
              </tr>
              <tr v-if="dataLength === 0">
                <td :colspan="Math.max(1, columns.length + (hasActions ? 1 : 0))">
                  <Empty :class="styles.arrayList.noData" :image="Empty.PRESENTED_IMAGE_SIMPLE" />
                </td>
              </tr>
            </tbody>
          </table>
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
import { Button, Empty, Space } from 'ant-design-vue';
import { DeleteOutlined, DownOutlined, PlusOutlined, UpOutlined } from '@ant-design/icons-vue';
import startCase from 'lodash/startCase';
import { computed, ref } from 'vue';
import { isControlEditable, useAntdvProps, useControlAppliedOptions } from '../util';
import { useStyles } from '../styles';
import { arrayDispatchProps } from './common';

const props = defineProps(rendererProps<ControlElement>());
const input = useJsonFormsArrayControl(props as RendererProps<ControlElement>);
const appliedOptions = useControlAppliedOptions(input);
const styles = useStyles(input.control.value.uischema);
const antdvProps = useAntdvProps(appliedOptions);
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
const title = (column: TableColumn) =>
  column.headerName ??
  control.value.schema.properties?.[column.field]?.title ??
  (column.field ? startCase(column.field) : (control.value.schema.title ?? 'Value'));
</script>

<style scoped>
.jsonforms-antdv-array-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--ant-color-border, #d9d9d9);
  border-radius: 6px;
}
.jsonforms-antdv-array-table {
  width: 100%;
  border-collapse: collapse;
}
.jsonforms-antdv-array-table th,
.jsonforms-antdv-array-table td {
  padding: 0.5rem 0.75rem;
  border-bottom: 1px solid var(--ant-color-border-secondary, #f0f0f0);
  text-align: start;
  vertical-align: middle;
}
.jsonforms-antdv-array-table th {
  font-size: 0.82rem;
  font-weight: 600;
}
.jsonforms-antdv-array-table tbody tr:last-child td {
  border-bottom: 0;
}
.jsonforms-antdv-array-actions-column {
  width: 1%;
  white-space: nowrap;
  text-align: center !important;
}
:deep(.jsonforms-antdv-array-required) {
  color: var(--ant-color-error, #ff4d4f);
}
</style>
