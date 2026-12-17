<template>
  <v-card
    v-if="control.visible"
    ref="tableRoot"
    tabindex="-1"
    :class="styles.arrayList.root"
    elevation="0"
    v-bind="vuetifyProps('v-card')"
  >
    <ArrayTableToolbar
      v-bind="{ label: computedLabel, panel, detail, canAdd, vuetifyProps }"
      :buttons="detailButtons"
      :styles="styles.arrayList"
      :translations="translations"
      :add-icon="icons.current.value.itemAdd"
      @add="addButtonClick"
    >
      <ArrayTableRowActions v-if="selectionWidth" :actions="bulkActions" />
    </ArrayTableToolbar>
    <v-card-text v-bind="vuetifyProps('v-card-text')">
      <TableDetailFrame
        :control="control"
        :panel="panel"
        :detail="detail"
        :reveal="revealFirstError"
      >
        <v-container justify-space-around align-content-center>
          <v-row class="justify-center">
            <v-table
              class="array-container flex"
              :class="{ 'jsonforms-vuetify-fixed-table': columnWidths.fixed.value }"
              :style="{
                '--jsonforms-table-width': columnWidths.tableStyle.value?.width,
                '--jsonforms-row-actions-width': actionWidth + 'px',
              }"
              v-bind="vuetifyProps('v-table')"
            >
              <ArrayTableHeader
                :columns="columns"
                :widths="columnWidths"
                :action-width="actionWidth"
                :selection-width="selectionWidth"
                :title="title"
                :show-required-marker="showRequiredMarker"
                required-class="text-error"
                :editable="hasActions"
                actions-class="jsonforms-vuetify-row-actions pa-0 text-center"
              >
                <template #selection>
                  <TableSelectionCell
                    :width="selectionWidth"
                    header
                    :label="detail.text('collection.selectPage', 'Select all rows on this page')"
                    :checked="selection.pageSelected.value"
                    :indeterminate="selection.pagePartiallySelected.value"
                    :disabled="!visibleRows.length"
                    @change="selection.select(visibleRows, $event)"
                  />
                </template>
              </ArrayTableHeader>
              <tbody>
                <tr
                  v-for="index in visibleRows"
                  :data-array-table-row="index"
                  :aria-current="isCurrentRow(index) ? 'true' : undefined"
                  tabindex="-1"
                  @click="selectForPanel(index)"
                  :key="`${control.path}-${control.data.length}-${index}`"
                  :class="styles.arrayList.item"
                >
                  <TableSelectionCell
                    :width="selectionWidth"
                    :label="
                      detail.text('collection.selectRow', 'Select row {index}', {
                        index: index + 1,
                      })
                    "
                    :checked="selection.rows.value.has(index)"
                    @change="selection.select([index], $event)"
                  />
                  <td
                    v-for="column in columns"
                    :class="{ 'jsonforms-table-fixed-cell': columnWidths.fixed.value }"
                    :key="
                      composePaths(
                        composePaths(control.path, `${columns.length}-${index}`),
                        column.field,
                      )
                    "
                  >
                    <component
                      :is="cellRenderer(column.field, column.scope)"
                      :schema="control.schema"
                      :uischema="resolveUiSchema(column.field)"
                      :table-cell-label="title(column)"
                      :path="composePaths(control.path, `${index}`)"
                      :array-item-path="composePaths(control.path, `${index}`)"
                      :enabled="control.enabled"
                      :readonly="control.readonly"
                      :renderers="control.renderers"
                      :cells="control.cells"
                    />
                  </td>
                  <td
                    v-if="hasActions"
                    class="jsonforms-vuetify-row-actions pa-0 text-center"
                    @click.stop
                  >
                    <div class="d-inline-flex flex-nowrap align-center ga-1">
                      <RowDetailActions :buttons="detailButtons" :state="detail" :index="index" />
                      <ArrayTableRowActions :actions="rowActions(index)" size="small" />
                    </div>
                  </td>
                </tr>
              </tbody>
            </v-table>
          </v-row>
        </v-container>
        <v-container v-if="dataLength === 0" :class="styles.arrayList.noData">
          {{ translations.noDataMessage }}
        </v-container>
        <CollectionPager
          v-bind="pagerProps"
          @page="goToPage"
          @size="changePageSize"
          @issue="revealIssue"
        />
      </TableDetailFrame>
    </v-card-text>
    <CollectionRemoveDialog :removal="removal" />
  </v-card>
</template>

<script setup lang="ts">
import { useVuetifyArrayControl } from '../util/controlFeedback';
import CollectionPager from '../components/CollectionPager.vue';
import TableDetailFrame from '../components/TableDetailFrame.vue';
import TableSelectionCell from '../components/TableSelectionCell.vue';
import { detailButtons } from '../components/rowDetailButtons';
import CollectionRemoveDialog from '../components/CollectionRemoveDialog.vue';
import ArrayTableToolbar from '../components/ArrayTableToolbar.vue';
import {
  ExtendedDispatchCell as DispatchCell,
  ExtendedDispatchRenderer as DispatchRenderer,
  ArrayTableHeader,
  RowDetailActions,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  arrayTableAdd,
  isControlEditable,
  tableColumns,
  useTableColumnPresentation,
  useArrayTableRows,
  useArrayRowRemoval,
  useArrayTranslations,
  useTableColumnWidths,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { composePaths, type ControlElement, type JsonSchema7 } from '@jsonforms/core';
import { rendererProps, useJsonFormsArrayControl } from '@jsonforms/vue';
import { useIcons } from '@jsonforms/vue-vuetify';
import { computed, ref, type ComponentPublicInstance } from 'vue';
import { VCard, VCardText, VContainer, VRow, VTable } from 'vuetify/components';
import ArrayTableRowActions from './ArrayTableRowActions.vue';
import {
  resolveTableCellUiSchema,
  useTableSelection,
  visibleTableColumns,
  type TableRowAction,
} from './ArrayTableRenderer';

const props = defineProps(rendererProps<ControlElement>());
const input = useVuetifyArrayControl(useJsonFormsArrayControl(props));
const { control, computedLabel, appliedOptions, styles, vuetifyProps } = input;
const translations = useArrayTranslations(control);
const icons = useIcons();
const tableRoot = ref<ComponentPublicInstance>();
const {
  panel,
  detail,
  isCurrentRow,
  visibleRows,
  pagerProps,
  goToPage,
  changePageSize,
  revealIssue,
  addAndReveal,
  revealFirstError,
} = useArrayTableRows(control, () => tableRoot.value?.$el);
const dataLength = computed(() => control.value.data?.length ?? 0);
const editable = computed(() => isControlEditable(control.value));
const selectionWidth = computed(() =>
  editable.value &&
  appliedOptions.value.disableRemove !== true &&
  (control.value.schema as JsonSchema7).readOnly !== true
    ? 40
    : 0,
);
const selection = useTableSelection(() => control.value.path, visibleRows, detail.trackRow);
const showSortButtons = computed(() => editable.value && appliedOptions.value.showSortButtons);
const removal = useArrayRowRemoval(
  control,
  appliedOptions,
  detail,
  (path, indices) => {
    input.removeItems?.(path, indices)();
    selection.reset();
  },
  'arrayTable',
  () => tableRoot.value?.$el,
  () => props.schema,
);
const bulkActions = computed<TableRowAction[]>(() => {
  const label = detail.text('collection.deleteSelected', 'Delete selected rows');
  return [
    {
      key: 'remove',
      label,
      tooltip: label,
      icon: icons.current.value.itemDelete,
      className: styles.arrayList.itemDelete,
      disabled: !removal.canRemove(selection.indices.value),
      run: (event) => removal.requestRemoval(selection.indices.value, event),
    },
  ];
});
const canAdd = computed(
  () =>
    editable.value &&
    appliedOptions.value.disableAdd !== true &&
    dataLength.value < removal.bounds.value.maxItems,
);
const columns = computed(() => {
  const authored = control.value.uischema.options?.columnDefs;
  const resolved = tableColumns(control.value.schema, authored);
  return Array.isArray(authored) ? resolved : visibleTableColumns(control.value, resolved);
});
const actionWidth = computed(
  () => (showSortButtons.value ? 96 : 0) + (detail.options.value ? 64 : 0),
);
const hasActions = computed(() => actionWidth.value > 0);
const columnWidths = useTableColumnWidths(
  () => columns.value,
  () => actionWidth.value + selectionWidth.value,
);
const resolveUiSchema = (field: string) => resolveTableCellUiSchema(control.value, field);
const cellRenderer = (field: string, scope?: string) =>
  scope === '#' || !field ? DispatchCell : DispatchRenderer;
const { title, showRequiredMarker } = useTableColumnPresentation(control);

const addButtonClick = arrayTableAdd(input, canAdd, addAndReveal);
function selectForPanel(index: number) {
  if (detail.isPanel.value) void detail.select(index);
}

function rowActions(index: number): TableRowAction[] {
  if (!showSortButtons.value) return [];
  const { path } = control.value;
  const messages = translations.value;
  const { current } = icons;
  const { arrayList } = styles;
  return [
    {
      key: 'up',
      label: messages.upAriaLabel,
      tooltip: messages.up,
      icon: current.value.itemMoveUp,
      className: arrayList.itemMoveUp,
      disabled: index <= 0,
      run: () => {
        void detail.mutate(index, (target) => input.moveUp?.(path, target)());
      },
    },
    {
      key: 'down',
      label: messages.downAriaLabel,
      tooltip: messages.down,
      icon: current.value.itemMoveDown,
      className: arrayList.itemMoveDown,
      disabled: index >= dataLength.value - 1,
      run: () => {
        void detail.mutate(index, (target) => input.moveDown?.(path, target)());
      },
    },
  ];
}
</script>

<style scoped>
:deep(.jsonforms-vuetify-row-actions) {
  width: var(--jsonforms-row-actions-width);
}

.array-container {
  width: 100%;
}
.array-container tbody tr td {
  border-bottom: none !important;
}

.array-container tbody tr td .container {
  padding: 0;
  margin: 0;
}
</style>

<style scoped>
.jsonforms-vuetify-fixed-table :deep(.v-table__wrapper > table) {
  width: var(--jsonforms-table-width, 100%);
  min-width: var(--jsonforms-table-width, 0);
  table-layout: fixed;
}
</style>
