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
    />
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
              :style="{ '--jsonforms-table-width': columnWidths.tableStyle.value?.width }"
              v-bind="vuetifyProps('v-table')"
            >
              <ArrayTableHeader
                :columns="columns"
                :widths="columnWidths"
                :action-width="actionWidth"
                :title="title"
                :show-required-marker="showRequiredMarker"
                required-class="text-error"
                :editable="hasActions"
                :actions-class="actionsClass"
              />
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
                  <td v-if="hasActions" :class="actionsClass" @click.stop>
                    <RowDetailActions :buttons="detailButtons" :state="detail" :index="index" />
                    <ArrayTableRowActions :actions="rowActions(index)" />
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
import { composePaths, type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsArrayControl } from '@jsonforms/vue';
import { useIcons } from '@jsonforms/vue-vuetify';
import { computed, ref, type ComponentPublicInstance } from 'vue';
import { VCard, VCardText, VContainer, VRow, VTable } from 'vuetify/components';
import ArrayTableRowActions from './ArrayTableRowActions.vue';
import {
  resolveTableCellUiSchema,
  visibleTableColumns,
  type TableRowAction,
} from './ArrayTableRenderer';

const props = defineProps(rendererProps<ControlElement>());
const input = useVuetifyArrayControl(useJsonFormsArrayControl(props));
const { control, computedLabel, appliedOptions, styles, vuetifyProps } = input;
const translations = useArrayTranslations(control);
const icons = useIcons();
const tableRoot = ref<ComponentPublicInstance>();
const hasActions = computed(() => editable.value || !!detail.options.value);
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
const actionsClass = computed(() =>
  appliedOptions.value.showSortButtons ? 'fixed-cell' : 'fixed-cell-small',
);
const removal = useArrayRowRemoval(
  control,
  appliedOptions,
  detail,
  (path, indices) => input.removeItems?.(path, indices)(),
  'arrayTable',
  () => tableRoot.value?.$el,
  () => props.schema,
);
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
  () =>
    (editable.value ? (appliedOptions.value.showSortButtons ? 160 : 72) : 0) +
    (detail.options.value ? 130 : 0),
);
const columnWidths = useTableColumnWidths(
  () => columns.value,
  () => actionWidth.value,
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
  if (!editable.value) return [];
  const { path } = control.value;
  const messages = translations.value;
  const { current } = icons;
  const { arrayList } = styles;
  const remove: TableRowAction = {
    key: 'remove',
    label: messages.removeAriaLabel,
    tooltip: messages.removeTooltip,
    icon: current.value.itemDelete,
    className: arrayList.itemDelete,
    disabled: !removal.canRemove([index]),
    run: (event) => removal.requestRemoval([index], event),
  };
  if (!appliedOptions.value.showSortButtons) return [remove];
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
    remove,
  ];
}
</script>

<style scoped>
:deep(.fixed-cell) {
  width: 150px;
  padding-left: 0 !important;
  padding-right: 0 !important;
  text-align: center;
}

:deep(.fixed-cell-small) {
  width: 50px;
  padding-left: 0 !important;
  padding-right: 0 !important;
  text-align: center;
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
