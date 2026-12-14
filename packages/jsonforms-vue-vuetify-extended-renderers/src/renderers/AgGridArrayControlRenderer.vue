<template>
  <v-card
    v-if="control.visible"
    :class="styles.arrayList.root"
    elevation="0"
    v-bind="vuetifyProps('v-card')"
  >
    <v-card-title :class="styles.arrayList.title" v-bind="vuetifyProps('v-card-title')">
      <v-toolbar flat :class="styles.arrayList.toolbar" v-bind="vuetifyProps('v-toolbar')">
        <v-toolbar-title :class="styles.arrayList.label">{{ computedLabel }}</v-toolbar-title>
        <v-spacer></v-spacer>
        <ArrayPanelToggle :panel="panel" :label="computedLabel" />
        <RowDetailActions :buttons="detailButtons" :state="detail" />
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
              :disabled="
                !control.enabled ||
                (appliedOptions.restrict &&
                  control.arraySchema !== undefined &&
                  control.arraySchema.maxItems !== undefined &&
                  dataLength >= control.arraySchema.maxItems)
              "
              @click="addButtonClick"
            >
              <v-icon>{{ icons.current.value.itemAdd }}</v-icon>
            </v-btn>
          </template>
          {{ control.translations.addTooltip }}
        </v-tooltip>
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
      </v-toolbar>
    </v-card-title>

    <v-card-text v-bind="vuetifyProps('v-card-text')">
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
import CollectionPager from '../components/CollectionPager.vue';
import ArrayPanelToggle from '../components/ArrayPanelToggle.vue';
import {
  ExtendedDispatchCell as DispatchCell,
  RowDetailActions,
  fileControlTester,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  useArrayPanelState,
  useRowDetails,
  type RowDetailState,
  LabelInterpolationContextKey,
  labelCellSummary,
  labelSummaryText,
  tableColumns,
  useLabelEvaluator,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { resolveTableCellUiSchema } from '../overrides/ArrayTableRenderer';
import VAgGrid from '../components/VAgGrid/VAgGrid.vue';
import { useIcons } from '../icons';
import { useGridTablePages } from '../util/gridTablePages';
import TableDetailFrame from '../components/TableDetailFrame.vue';
import { detailButtons } from '../components/rowDetailButtons';
import { gridDetailColumn, useGridRowDetails } from '../util/gridRowDetails';
import { gridRowValue, useGridRows } from '../util/gridRows';
import { useGridRowRemoval } from '../util/useGridRowRemoval';
import {
  fileColumnOptions,
  gridLeaves,
  isFormColumn,
  mapGridColumns,
  rendererDefaults,
  withDragColumn,
  type GridColumn,
} from '../util/gridTableColumns';
import {
  composePaths,
  createDefaultValue,
  Resolve,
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
import { useVuetifyArrayControl } from '@jsonforms/vue-vuetify';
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
} from 'ag-grid-community';
import isEqual from 'lodash/isEqual';
import startCase from 'lodash/startCase';
import {
  computed,
  defineComponent,
  h,
  inject,
  nextTick,
  ref,
  shallowRef,
  toValue,
  watch,
  type ComputedRef,
  type PropType,
} from 'vue';
import {
  VBtn,
  VCard,
  VCardActions,
  VCardText,
  VCardTitle,
  VDialog,
  VIcon,
  VProgressCircular,
  VSpacer,
  VToolbar,
  VToolbarTitle,
  VTooltip,
} from 'vuetify/components';

type ArrayControl = ReturnType<typeof mapStateToArrayControlProps>;

function resolveCellSchema(
  control: Pick<ArrayControl, 'schema' | 'rootSchema'>,
  propertyName: string,
): JsonSchema {
  if (!propertyName) return control.schema;
  return (
    Resolve.schema(control.schema, `#/properties/${propertyName}`, control.rootSchema) ??
    control.schema.properties?.[propertyName] ??
    control.schema
  );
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
      return () => {
        const { propertyName, rowBound, node, control: currentControl, sourceIndex } = params;
        const index = sourceIndex(node.id);
        if (index === undefined) return null;
        const control = currentControl.value;
        const arrayItemPath = composePaths(control.path, String(index));
        return h(DispatchCell, {
          schema: resolveCellSchema(control, rowBound ? '' : propertyName),
          uischema: resolveTableCellUiSchema(control, propertyName, rowBound),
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
    VBtn,
    VCard,
    VCardActions,
    VCardText,
    VCardTitle,
    VDialog,
    VIcon,
    VProgressCircular,
    VSpacer,
    VToolbar,
    VToolbarTitle,
    VTooltip,
    ArrayPanelToggle,
    VAgGrid,
    CollectionPager,
    TableDetailFrame,
    RowDetailActions,
  },
  props: {
    ...rendererProps<ControlElement>(),
  },
  setup(props: RendererProps<ControlElement>) {
    const icons = useIcons();
    const input = useVuetifyArrayControl(useJsonFormsArrayControl(props));
    const form = useJsonForms();
    const hostContext = inject(LabelInterpolationContextKey, undefined);
    const { gridRows, getRowId, sourceIndex } = useGridRows(() => input.control.value.data);

    const gridApi = shallowRef<GridApi | null>(null);
    const selectedIndexes = ref<number[]>([]);
    const gridHost = ref<HTMLElement>();
    const panel = useArrayPanelState(input.control);
    const detail: RowDetailState = useRowDetails(input.control);
    const { highlight, selectGridRow } = useGridRowDetails(detail, gridHost, gridApi);

    const suppressRowDrag = ref(!input.control.value.enabled);

    const schema = ref(input.control.value.schema);
    watch(
      () => input.control.value.schema,
      (newSchema) => {
        schema.value = newSchema;
      },
    );
    const showSortButtons = ref(input.appliedOptions.value.showSortButtons);
    watch(
      () => input.appliedOptions.value.showSortButtons,
      (newValue) => {
        showSortButtons.value = newValue;
      },
    );
    const enabled = ref(input.control.value.enabled);
    watch(
      () => input.control.value.enabled,
      (newValue) => {
        enabled.value = newValue;
      },
    );

    const baseGridOptions = computed<GridOptions>(
      () => props.uischema?.options?.agGridOptions ?? {},
    );
    const paging = useGridTablePages(input.control, baseGridOptions, gridApi, detail, panel.expand);
    const rootSchema = computed(() => input.control.value.rootSchema);
    const config = computed(() => input.control.value.config);
    const authoredColumns = computed<GridColumn[]>(
      () =>
        baseGridOptions.value.columnDefs ??
        tableColumns(schema.value, props.uischema.options?.columnDefs),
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

    const gridValueOptions = (
      defaults: ColDef | undefined,
      rowBound: boolean,
      summary: ReturnType<typeof labelCellSummary>,
    ): ColDef => {
      if (!summary) {
        return rowBound
          ? { valueGetter: defaults?.valueGetter ?? (({ data }) => gridRowValue(data)) }
          : {};
      }
      return {
        filter: defaults?.filter ?? 'agTextColumnFilter',
        valueGetter:
          defaults?.valueGetter ??
          (({ data, node }) => {
            if (!node || node.sourceRowIndex < 0) return '';
            return labelSummaryText(
              form,
              summary,
              composePaths(input.control.value.path, String(node.sourceRowIndex)),
              gridRowValue(data),
              toValue(hostContext),
              evaluator.value,
            );
          }),
      };
    };

    const columnDefs = computed<GridColumn[]>(() => {
      const defaults = baseGridOptions.value.defaultColDef;
      const columnControl = {
        schema: schema.value,
        uischema: props.uischema,
        rootSchema: rootSchema.value,
      };
      const columns = mapGridColumns(authoredColumns.value, (column) => {
        const { scope, ...native } = column;
        if (!isFormColumn(column, schema.value)) return native;
        const { field } = column;
        const rowBound = scope === '#' || field === '';
        const cellSchema = resolveCellSchema(columnControl, rowBound ? '' : field);
        const cellUi = resolveTableCellUiSchema(columnControl, field, rowBound);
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
          editable: defaults?.editable ?? false,
          ...(file && fileColumnOptions(defaults)),
          ...gridValueOptions(defaults, rowBound, summary),
          ...rendererDefaults(native, defaults, cellRendererSelector, !!summary),
          ...native,
        };
      });
      const result = enabled.value && showSortButtons.value ? withDragColumn(columns) : columns;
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
        suppressRowDrag: baseOptions.suppressRowDrag || suppressRowDrag.value,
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
    const dataLength = computed(() => input.control.value.data?.length || 0);
    const onGridReady = (event: GridReadyEvent) => {
      gridApi.value = event.api;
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
    const sortedGrid = ref(false);
    const filteredGrid = ref(false);

    const onSelectionChanged = (event: SelectionChangedEvent) => {
      syncSelection(event.api);
    };

    const onSortChanged = (event: SortChangedEvent) => {
      sortedGrid.value = event.api.getColumnState().filter((col) => col.sort).length > 0;

      suppressRowDrag.value = filteredGrid.value || sortedGrid.value;
    };

    const onFilterChanged = (event: FilterChangedEvent) => {
      filteredGrid.value = Object.keys(event.api.getFilterModel()).length > 0;

      suppressRowDrag.value = filteredGrid.value || sortedGrid.value;
    };

    const onRowDragEnd = (event: RowDragEndEvent) => {
      const from = event.node.sourceRowIndex;
      const to = event.overNode?.sourceRowIndex;
      if (from < 0 || to === undefined || to < 0 || from === to) return;

      void detail.mutateRows([from, to], ([source, target]) => {
        const { path } = input.control.value;
        const step = source > target ? -1 : 1;
        const move = source > target ? input.moveUp : input.moveDown;
        for (let index = source; index !== target; index += step) move?.(path, index)();
        event.api.clearFocusedCell();
      });
    };

    const rowSelection = ref<RowSelectionOptions | 'single' | 'multiple'>({
      mode: 'multiRow',
      checkboxes: enabled.value,
      headerCheckbox: enabled.value,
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
      dataLength,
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
    createDefaultValue,
    addButtonClick() {
      this.addAndReveal(
        this.addItem(
          this.control.path,
          createDefaultValue(this.control.schema, this.control.rootSchema),
        ),
      );
    },
  },
});

export default AgGridArrayControlRenderer;
</script>
