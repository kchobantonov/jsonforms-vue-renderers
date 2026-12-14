<template>
  <v-card
    v-if="control.visible"
    ref="tableRoot"
    :class="styles.arrayList.root"
    elevation="0"
    v-bind="vuetifyProps('v-card')"
  >
    <v-card-title :class="styles.arrayList.title" v-bind="vuetifyProps('v-card-title')">
      <v-toolbar flat :class="styles.arrayList.toolbar" v-bind="vuetifyProps('v-toolbar')">
        <v-toolbar-title :class="styles.arrayList.label">{{ computedLabel }}</v-toolbar-title>
        <v-spacer></v-spacer>
        <ArrayPanelToggle :panel="panel" :label="computedLabel" />
        <RowDetailActions :state="detail" />
        <v-tooltip location="bottom">
          <template v-slot:activator="{ props }">
            <v-btn
              icon
              variant="text"
              elevation="0"
              small
              :aria-label="control.translations.addAriaLabel"
              v-bind="props"
              :class="styles.arrayList.addButton"
              :disabled="!canAdd"
              @click="addButtonClick"
            >
              <v-icon>{{ icons.current.value.itemAdd }}</v-icon>
            </v-btn>
          </template>
          {{ control.translations.addTooltip }}
        </v-tooltip>
      </v-toolbar>
    </v-card-title>
    <v-card-text v-bind="vuetifyProps('v-card-text')">
      <CollectionFeedback :control="control" :reveal="revealFirstError">
        <template #reveal="{ label, reveal }">
          <VBtn variant="text" size="small" @click="reveal">{{ label }}</VBtn>
        </template>
      </CollectionFeedback>
      <ArrayPanelBody :panel="panel">
        <RowDetailFrame :state="detail" :schema="control.schema">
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
                      v-for="{ field: propName } in columns"
                      :class="{ 'jsonforms-table-fixed-cell': columnWidths.fixed.value }"
                      :key="
                        composePaths(
                          composePaths(control.path, `${columns.length}-${index}`),
                          propName,
                        )
                      "
                    >
                      <dispatch-renderer
                        :schema="control.schema"
                        :uischema="resolveUiSchema(propName)"
                        :path="composePaths(control.path, `${index}`)"
                        :enabled="control.enabled"
                        :readonly="control.readonly"
                        :renderers="control.renderers"
                        :cells="control.cells"
                      />
                    </td>
                    <td v-if="hasActions" :class="actionsClass" @click.stop>
                      <RowDetailActions :state="detail" :index="index" />
                      <ArrayTableRowActions :actions="rowActions(index)" />
                    </td>
                  </tr>
                </tbody>
              </v-table>
            </v-row>
          </v-container>
          <v-container v-if="dataLength === 0" :class="styles.arrayList.noData">
            {{ control.translations.noDataMessage }}
          </v-container>
          <CollectionPager
            v-bind="pagerProps"
            @page="goToPage"
            @size="changePageSize"
            @issue="revealIssue"
          />
        </RowDetailFrame>
      </ArrayPanelBody>
    </v-card-text>
  </v-card>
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
  useArrayPanelState,
  useRowDetails,
  isControlEditable,
  tableColumns,
  useArrayTablePages,
  useTableColumnWidths,
  type TableColumn,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { composePaths, createDefaultValue, type ControlElement } from '@jsonforms/core';
import { DispatchRenderer, rendererProps, useJsonFormsArrayControl } from '@jsonforms/vue';
import { useIcons, useVuetifyArrayControl } from '@jsonforms/vue-vuetify';
import startCase from 'lodash/startCase';
import { computed, ref, type ComponentPublicInstance } from 'vue';
import {
  VBtn,
  VCard,
  VCardText,
  VCardTitle,
  VContainer,
  VIcon,
  VRow,
  VSpacer,
  VTable,
  VToolbar,
  VToolbarTitle,
  VTooltip,
} from 'vuetify/components';
import ArrayTableRowActions from './ArrayTableRowActions.vue';
import {
  resolveTableCellUiSchema,
  visibleTableColumns,
  type TableRowAction,
} from './ArrayTableRenderer';

const props = defineProps(rendererProps<ControlElement>());
const input = useVuetifyArrayControl(useJsonFormsArrayControl(props));
const { control, computedLabel, appliedOptions, styles, vuetifyProps } = input;
const icons = useIcons();
const tableRoot = ref<ComponentPublicInstance>();
const panel = useArrayPanelState(control);
const detail = useRowDetails(control);
const hasActions = computed(() => editable.value || !!detail.options.value);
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
  () => tableRoot.value?.$el,
  (index, trigger) => detail.select(index, true, trigger),
  panel.expand,
);
const dataLength = computed(() => control.value.data?.length ?? 0);
const editable = computed(() => isControlEditable(control.value));
const actionsClass = computed(() =>
  appliedOptions.value.showSortButtons ? 'fixed-cell' : 'fixed-cell-small',
);
const canAdd = computed(
  () =>
    editable.value &&
    (!appliedOptions.value.restrict ||
      dataLength.value < (control.value.arraySchema?.maxItems ?? Infinity)),
);
const canRemove = computed(
  () =>
    editable.value &&
    (!appliedOptions.value.restrict ||
      dataLength.value > (control.value.arraySchema?.minItems ?? 0)),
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
const title = (column: TableColumn) =>
  column.headerName ??
  control.value.schema.properties?.[column.field]?.title ??
  (column.field ? startCase(column.field) : (control.value.schema.title ?? 'Value'));

function addButtonClick() {
  if (!canAdd.value) return;
  void addAndReveal(
    input.addItem(
      control.value.path,
      createDefaultValue(control.value.schema, control.value.rootSchema),
    ),
  );
}
function selectForPanel(index: number) {
  if (detail.isPanel.value) void detail.select(index);
}

function rowActions(index: number): TableRowAction[] {
  if (!editable.value) return [];
  const { path, translations } = control.value;
  const { current } = icons;
  const { arrayList } = styles;
  const remove: TableRowAction = {
    key: 'remove',
    label: translations.removeAriaLabel,
    tooltip: translations.removeTooltip,
    icon: current.value.itemDelete,
    className: arrayList.itemDelete,
    disabled: !canRemove.value,
    run: () => {
      void detail.mutate(index, (target) => input.removeItems?.(path, [target])());
    },
  };
  if (!appliedOptions.value.showSortButtons) return [remove];
  return [
    {
      key: 'up',
      label: translations.upAriaLabel,
      tooltip: translations.up,
      icon: current.value.itemMoveUp,
      className: arrayList.itemMoveUp,
      disabled: index <= 0,
      run: () => {
        void detail.mutate(index, (target) => input.moveUp?.(path, target)());
      },
    },
    {
      key: 'down',
      label: translations.downAriaLabel,
      tooltip: translations.down,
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
