<template>
  <v-card
    v-if="control.visible"
    :class="styles.arrayList.root"
    elevation="0"
    v-bind="vuetifyProps('v-card')"
  >
    <ArrayTableToolbar
      v-bind="{ label: computedLabel, panel, detail, canAdd, vuetifyProps }"
      :buttons="detailButtons"
      :styles="styles.arrayList"
      :translations="control.translations"
      :add-icon="icons.current.value.itemAdd"
      @add="addButtonClick"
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
            :disabled="!removal.canRemoveSelected.value"
            @click="requestRowRemoval"
          >
            <v-icon class="notranslate">{{ icons.current.value.itemDelete }}</v-icon>
          </v-btn>
        </template>
        {{ control.translations.removeTooltip }}
      </v-tooltip>
    </ArrayTableToolbar>

    <v-card-text v-bind="vuetifyProps('v-card-text')">
      <VAlert v-if="addedHidden" type="info" variant="tonal" density="compact" role="status">
        {{ t('collection.addedHidden', 'The new item is hidden by the current filter.') }}
        <template #append>
          <VBtn variant="text" @click="revealFilteredAddition">
            {{ t('collection.clearFilters', 'Clear filters') }}
          </VBtn>
        </template>
      </VAlert>
      <TableDetailFrame
        :control="control"
        :panel="panel"
        :detail="detail"
        :reveal="revealFirstError"
      >
        <div ref="gridHost" tabindex="-1">
          <v-ag-grid
            @pagination-changed="syncPage($event.api)"
            @model-updated="modelUpdated($event.api)"
            @viewport-changed="highlight"
            @cell-clicked="selectGridRow"
            :rowData="gridRows"
            v-bind="gridOptions"
            :rowSelection="rowSelection"
            @grid-ready="onGridReady"
            @selection-changed="onSelectionChanged"
            @filter-changed="onFilterChanged"
            @sort-changed="onSortChanged"
            @row-drag-end="onRowDragEnd"
            :style="{
              width: appliedOptions.gridWidth || '100%',
              height: appliedOptions.gridHeight || '400px',
            }"
          >
          </v-ag-grid>
        </div>
        <CollectionPager
          v-bind="pagerProps"
          @page="goToPage"
          @size="changePageSize"
          @issue="revealIssue"
        />
      </TableDetailFrame>
    </v-card-text>
    <VDialog
      :model-value="removal.isConfirming.value"
      :aria-label="removeTitle"
      max-width="600"
      @update:model-value="(open) => !open && removal.cancelRemoval()"
      @after-leave="restoreRemovalFocus"
    >
      <VCard>
        <VCardTitle>{{ removeTitle }}</VCardTitle>
        <VCardText>{{
          t('confirm.delete.message', 'The selected rows will be removed.')
        }}</VCardText>
        <VCardActions>
          <VSpacer />
          <VBtn variant="text" autofocus @click="removal.cancelRemoval">{{
            t('confirm.decline', 'Cancel')
          }}</VBtn>
          <VBtn variant="text" @click="removal.confirmRemoval">{{
            t('confirm.accept', 'Confirm')
          }}</VBtn>
        </VCardActions>
      </VCard>
    </VDialog>
  </v-card>
</template>

<script lang="ts">
import { useVuetifyArrayControl } from '../util/controlFeedback';
import CollectionPager from '../components/CollectionPager.vue';
import ArrayTableToolbar from '../components/ArrayTableToolbar.vue';
import {
  ExtendedDispatchCell as DispatchCell,
  fileControlTester,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  createArrayItemValue,
  CellFeedbackIdScope,
  isControlEditable,
  useArrayPanelState,
  useRowDetails,
  type RowDetailState,
  LabelInterpolationContextKey,
  labelCellSummary,
  labelSummaryText,
  tableColumns,
  useLabelEvaluator,
} from '@chobantonov/jsonforms-vue-renderer-common';
import VAgGrid from '../components/VAgGrid/VAgGrid.vue';
import { useIcons } from '../icons';
import { useGridTablePages } from '../util/gridTablePages';
import TableDetailFrame from '../components/TableDetailFrame.vue';
import { detailButtons } from '../components/rowDetailButtons';
import { gridDetailColumn, useGridRowDetails } from '../util/gridRowDetails';
import { gridRowValue, useGridRows } from '../util/gridRows';
import { useGridNativeEditing } from '../util/gridNativeEditing';
import { useGridRowRemoval } from '../util/useGridRowRemoval';
import {
  fileColumnOptions,
  gridCellBinding,
  gridLeaves,
  isFormColumn,
  mapGridColumns,
  rendererDefaults,
  withDragColumn,
  type GridColumn,
} from '../util/gridTableColumns';
import {
  composePaths,
  type ControlElement,
  type JsonSchema,
  type mapStateToArrayControlProps,
} from '@jsonforms/core';
import {
  rendererProps,
  useJsonForms,
  useJsonFormsArrayControl,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';

import type {
  CellRendererSelectorResult,
  ColDef,
  FilterChangedEvent,
  GridApi,
  GridOptions,
  GridReadyEvent,
  ICellRendererParams,
  RowDragEndEvent,
  RowSelectionOptions,
  SelectionChangedEvent,
  SortChangedEvent,
  ValueGetterFunc,
} from 'ag-grid-community';
import isEqual from 'lodash/isEqual';
import startCase from 'lodash/startCase';
import {
  computed,
  defineComponent,
  h,
  inject,
  provide,
  nextTick,
  ref,
  shallowRef,
  toValue,
  watch,
  type ComputedRef,
  type PropType,
} from 'vue';
import {
  VAlert,
  VBtn,
  VCard,
  VCardActions,
  VCardText,
  VDialog,
  VIcon,
  VProgressCircular,
  VTooltip,
} from 'vuetify/components';

type ArrayControl = ReturnType<typeof mapStateToArrayControlProps>;

const gridScopes = new WeakMap<GridApi, number>();
let nextGridScope = 0;

function gridCellScope(params: ICellRendererParams, field: string) {
  let scope = gridScopes.get(params.api);
  if (scope === undefined) gridScopes.set(params.api, (scope = nextGridScope++));
  const column = params.column?.getColId() ?? field;
  return [scope, params.node.id ?? '', column].map(encodeURIComponent).join(':');
}

const components = {
  DispatchCellRenderer: defineComponent({
    name: 'DispatchCellRenderer',
    components: { DispatchCell },
    props: {
      params: {
        type: Object as PropType<
          ICellRendererParams & {
            propertyName: string;
            rowBound: boolean;
            control: ComputedRef<ArrayControl>;
            sourceIndex: (id: string | undefined) => number | undefined;
          }
        >,
        required: true,
      },
    },
    setup({ params }) {
      // AG Grid mounts cell components outside the grid's Vue component tree.
      provide(CellFeedbackIdScope, gridCellScope(params, params.propertyName));
      return () => {
        const { propertyName, rowBound, node, control: currentControl, sourceIndex } = params;
        const index = sourceIndex(node.id);
        if (index === undefined) return null;
        const control = currentControl.value;
        const arrayItemPath = composePaths(control.path, String(index));
        const { schema, ui, authoredSchema } = gridCellBinding(
          control,
          propertyName,
          rowBound ? '#' : undefined,
        );
        return h(DispatchCell, {
          schema,
          authoredSchema,
          uischema: ui,
          path: composePaths(arrayItemPath, rowBound ? '' : propertyName),
          arrayItemPath,
          enabled: control.enabled,
          readonly: control.readonly,
          renderers: control.renderers,
          cells: control.cells,
        });
      };
    },
    methods: {
      // ag grid will check if we have a refresh function that will return true then it will reuse the renderer instead of recreating it
      refresh(
        _params: ICellRendererParams<any, any, any> & {
          propertyName: string;
        },
      ) {
        return true;
      },
    },
  }),
};

// Define the component with explicit typing
const AgGridArrayControlRenderer = defineComponent({
  name: 'AgGridArrayControlRenderer',
  components: {
    VAlert,
    VBtn,
    VCard,
    VCardActions,
    VCardText,
    VDialog,
    VIcon,
    VProgressCircular,
    VTooltip,
    ArrayTableToolbar,
    VAgGrid,
    CollectionPager,
    TableDetailFrame,
  },
  props: {
    ...rendererProps<ControlElement>(),
  },
  setup(props: RendererProps<ControlElement>) {
    const icons = useIcons();
    const input = useVuetifyArrayControl(useJsonFormsArrayControl(props));
    const form = useJsonForms();
    const hostContext = inject(LabelInterpolationContextKey, undefined);
    const gridApi = shallowRef<GridApi | null>(null);
    const selectedIndexes = ref<number[]>([]);
    const gridHost = ref<HTMLElement>();
    const panel = useArrayPanelState(input.control);
    const detail: RowDetailState = useRowDetails(input.control);
    const { gridRows, getRowId, sourceIndex } = useGridRows(
      () => input.control.value.data,
      detail.isScopedRowUpdate,
    );
    const { highlight, selectGridRow } = useGridRowDetails(detail, gridHost, gridApi);

    const editable = computed(() => isControlEditable(input.control.value));
    const dataLength = computed(() => input.control.value.data?.length ?? 0);
    const sortedGrid = ref(false);
    const filteredGrid = ref(false);

    const schema = ref(input.control.value.schema);
    watch(
      () => input.control.value.schema,
      (newSchema) => {
        schema.value = newSchema;
      },
    );
    const baseGridOptions = computed<GridOptions>(
      () => props.uischema?.options?.agGridOptions ?? {},
    );
    const suppressRowDrag = computed(
      () =>
        !editable.value ||
        sortedGrid.value ||
        filteredGrid.value ||
        !!baseGridOptions.value.suppressRowDrag,
    );
    const paging = useGridTablePages(input.control, baseGridOptions, gridApi, detail, panel.expand);
    const rootSchema = computed(() => input.control.value.rootSchema);
    const config = computed(() => input.control.value.config);
    const authoredColumns = computed<GridColumn[]>(
      () =>
        baseGridOptions.value.columnDefs ??
        tableColumns(schema.value, props.uischema.options?.columnDefs),
    );
    const nativeEditing = useGridNativeEditing(
      input.control,
      authoredColumns,
      sourceIndex,
      gridApi,
      detail.dispatchRowEdit,
    );
    const formColumns = computed(() =>
      gridLeaves(authoredColumns.value).filter((column) => isFormColumn(column, schema.value)),
    );
    const summaryFor = (column: ColDef & { field: string }) =>
      labelCellSummary(props.uischema.options?.cells?.[column.field]?.summary);
    const hasSummaries = computed(() => formColumns.value.some(summaryFor));
    const { evaluator } = useLabelEvaluator(() =>
      formColumns.value.some((column) => summaryFor(column)?.options?.interpolate === true),
    );

    watch(
      [
        () => form.core?.data,
        () => form.i18n?.locale,
        () => form.i18n?.translate,
        config,
        () => evaluator.value,
        () => toValue(hostContext),
      ],
      (next, previous) => {
        if (!hasSummaries.value || !gridApi.value || isEqual(next, previous)) return;
        gridApi.value.resetQuickFilter();
        gridApi.value.refreshClientSideRowModel('filter');
      },
      { flush: 'post' },
    );

    const summaryValueGetter =
      (summary: NonNullable<ReturnType<typeof labelCellSummary>>): ValueGetterFunc =>
      ({ data, node }) => {
        if (!node || node.sourceRowIndex < 0) return '';
        return labelSummaryText(
          form,
          summary,
          composePaths(input.control.value.path, String(node.sourceRowIndex)),
          gridRowValue(data),
          toValue(hostContext),
          evaluator.value,
        );
      };

    const gridValueOptions = (
      { filter, valueGetter }: ColDef,
      rowBound: boolean,
      summary: ReturnType<typeof labelCellSummary>,
    ): ColDef => {
      if (!summary) {
        return rowBound ? { valueGetter: valueGetter ?? (({ data }) => gridRowValue(data)) } : {};
      }
      return {
        filter: filter ?? 'agTextColumnFilter',
        valueGetter: valueGetter ?? summaryValueGetter(summary),
      };
    };

    const showDragColumn = computed(
      () => editable.value && input.appliedOptions.value.showSortButtons,
    );
    const columnDefs = computed<GridColumn[]>(() => {
      const defaults = baseGridOptions.value.defaultColDef ?? {};
      const columnControl = {
        schema: schema.value,
        uischema: props.uischema,
        rootSchema: rootSchema.value,
      };
      const columns = mapGridColumns(authoredColumns.value, (column) => {
        const { scope, ...native } = column;
        if (!isFormColumn(column, schema.value)) return nativeEditing.unboundColumn(native);
        const { field } = column;
        const {
          rowBound,
          schema: cellSchema,
          ui: cellUi,
        } = gridCellBinding(columnControl, field, scope);
        const summary = labelCellSummary(cellUi.options?.summary);
        const file =
          fileControlTester({ ...cellUi, scope: '#' }, cellSchema, {
            rootSchema: columnControl.rootSchema,
            config: config.value,
          }) >= 0;
        const cellRendererSelector = (
          params: ICellRendererParams,
        ): CellRendererSelectorResult | undefined =>
          params.node.group
            ? undefined
            : {
                component: 'DispatchCellRenderer',
                params: { propertyName: field, rowBound, control: input.control, sourceIndex },
              };
        return {
          headerName: cellSchema.title ?? startCase(field),
          autoHeight: true,
          ...fileColumnOptions(file, defaults),
          ...gridValueOptions(defaults, rowBound, summary),
          ...rendererDefaults(native, defaults, cellRendererSelector, !!summary),
          ...native,
          editable: nativeEditing.allowEdit(native, defaults),
        };
      });
      const result = showDragColumn.value ? withDragColumn(columns) : columns;
      return detail.options.value ? [...result, gridDetailColumn(detail)] : result;
    });

    const gridProps = computed((previous: Record<string, unknown> | undefined) => {
      const next = input.vuetifyProps('v-ag-grid');
      return previous && isEqual(previous, next) ? previous : next;
    });
    const gridOptions = computed<GridOptions>(() => {
      const { rowData: _rowData, ...baseOptions } = baseGridOptions.value;
      return {
        ...baseOptions,
        ...gridProps.value,
        ...paging.gridPagination.value,
        columnDefs: columnDefs.value,
        selectionColumnDef: {
          cellStyle: {
            display: 'flex',
            alignItems: 'center',
          },
          ...baseOptions.selectionColumnDef,
        },
        defaultColDef: {
          sortable: true,
          filter: true,
          resizable: true,
          ...baseOptions.defaultColDef,
        },
        components: { ...components, ...baseOptions.components },
        suppressRowDrag: suppressRowDrag.value,
        readOnlyEdit: true,
        onCellEditingStarted(event) {
          nativeEditing.start(event);
          const notify =
            (gridProps.value as GridOptions).onCellEditingStarted ??
            baseOptions.onCellEditingStarted;
          notify?.(event);
        },
        onCellEditingStopped(event) {
          nativeEditing.stop(event);
          const notify =
            (gridProps.value as GridOptions).onCellEditingStopped ??
            baseOptions.onCellEditingStopped;
          notify?.(event);
        },
        onCellEditRequest(event) {
          const notify =
            (gridProps.value as GridOptions).onCellEditRequest ?? baseOptions.onCellEditRequest;
          nativeEditing.request(event, notify);
        },
        getRowId,
      };
    });

    const syncSelection = (api: GridApi) => {
      selectedIndexes.value = api
        .getSelectedNodes()
        .map((node) => sourceIndex(node.id))
        .filter((index) => index !== undefined);
    };
    const modelUpdated = (api: GridApi) => {
      paging.syncRows(api);
      syncSelection(api);
      highlight();
    };
    const isGridSorted = (api: GridApi) => api.getColumnState().some((col) => col.sort);
    const onGridReady = (event: GridReadyEvent) => {
      gridApi.value = event.api;
      sortedGrid.value = isGridSorted(event.api);
      filteredGrid.value = event.api.isAnyFilterPresent();
      paging.syncRows(event.api);
      paging.syncPage(event.api);
    };

    const t = useTranslator();
    const removeTitle = computed(() => t.value('confirm.delete.title', 'Delete selected rows?'));
    const removal = useGridRowRemoval(
      input.control,
      input.appliedOptions,
      selectedIndexes,
      detail,
      (path, indices) => {
        input.removeItems?.(path, indices)();
        gridApi.value?.deselectAll();
      },
      () => props.schema,
    );
    const canAdd = computed(
      () =>
        editable.value &&
        input.appliedOptions.value.disableAdd !== true &&
        dataLength.value < removal.bounds.value.maxItems,
    );
    let removeTrigger: HTMLButtonElement | undefined;
    function requestRowRemoval(event: MouseEvent) {
      if (gridApi.value) syncSelection(gridApi.value);
      removal.requestRemoval();
      if (removal.isConfirming.value && event.currentTarget instanceof HTMLButtonElement) {
        removeTrigger = event.currentTarget;
      }
    }
    function restoreRemovalFocus() {
      const target =
        removeTrigger?.isConnected && !removeTrigger.disabled ? removeTrigger : gridHost.value;
      removeTrigger = undefined;
      target?.focus({ preventScroll: true });
    }
    const onSelectionChanged = (event: SelectionChangedEvent) => {
      syncSelection(event.api);
    };

    const onSortChanged = (event: SortChangedEvent) => {
      sortedGrid.value = isGridSorted(event.api);
    };

    const onFilterChanged = (event: FilterChangedEvent) => {
      filteredGrid.value = event.api.isAnyFilterPresent();
    };

    function dragDestination(event: RowDragEndEvent, from: number) {
      const to = event.overNode?.sourceRowIndex;
      return to === from ? undefined : to;
    }

    const onRowDragEnd = (event: RowDragEndEvent) => {
      const canReorder = () =>
        !suppressRowDrag.value && !event.api.isAnyFilterPresent() && !isGridSorted(event.api);
      if (!canReorder()) return;
      const from = event.node.sourceRowIndex;
      const to = dragDestination(event, from);
      if (to === undefined) return;

      void detail.mutateRows([from, to], ([source, target]) => {
        if (!canReorder()) return;
        const { path } = input.control.value;
        const step = Math.sign(target - source);
        const move = step < 0 ? input.moveUp : input.moveDown;
        for (let index = source; index !== target; index += step) move?.(path, index)();
        event.api.clearFocusedCell();
      });
    };

    const rowSelection = ref<RowSelectionOptions | 'single' | 'multiple'>({
      mode: 'multiRow',
      checkboxes: input.control.value.enabled,
      headerCheckbox: input.control.value.enabled,
    });

    return {
      ...input,
      ...paging,
      panel,
      onGridReady,
      gridApi,
      gridHost,
      detail,
      detailButtons,
      highlight,
      selectGridRow,
      modelUpdated,
      canAdd,
      icons,
      gridOptions,
      gridRows,
      selectedIndexes,
      removal,
      requestRowRemoval,
      restoreRemovalFocus,
      removeTitle,
      t,
      rowSelection,
      onSelectionChanged,
      onFilterChanged,
      onSortChanged,
      onRowDragEnd,
    };
  },
  methods: {
    composePaths,
    addButtonClick() {
      if (!this.canAdd) return;
      this.addAndReveal(
        () => {
          const { path, schema, rootSchema } = this.control;
          this.addItem(path, createArrayItemValue(schema, rootSchema))();
        },
        () => this.canAdd,
      );
    },
  },
});

export default AgGridArrayControlRenderer;
</script>
