import { ExtendedDispatchCell as DispatchCell } from '../components/ExtendedDispatchCell';
import { fileControlTester } from '../core/fileSchema';
import type { RowDetailButtons } from '../components/rowDetailButtons';
import { useGridTablePages } from './gridTablePages';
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
  useTableColumnPresentation,
  useLabelEvaluator,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { gridDetailColumn, useGridRowDetails } from './gridRowDetails';
import { gridRowValue, useGridRows } from './gridRows';
import { useGridNativeEditing } from './gridNativeEditing';
import { useGridRowRemoval } from './useGridRowRemoval';
import { requiredColumnHeader } from './gridColumnHeader';
import {
  fileColumnOptions,
  gridCellBinding,
  gridLeaves,
  isFormColumn,
  mapGridColumns,
  rendererDefaults,
  withDragColumn,
  type GridColumn,
} from './gridTableColumns';
import {
  composePaths,
  type ControlElement,
  type mapStateToArrayControlProps,
} from '@jsonforms/core';
import {
  useJsonForms,
  useTranslator,
  type RendererProps,
  type useJsonFormsArrayControl,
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
  ref,
  shallowRef,
  toValue,
  watch,
  type ComputedRef,
  type PropType,
} from 'vue';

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
            columnLabel: (id: string) => string | undefined;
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
          tableCellLabel: params.columnLabel(params.column?.getColId() ?? propertyName),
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

type GridArrayBinding = ReturnType<typeof useJsonFormsArrayControl> & {
  appliedOptions: ComputedRef<Record<string, unknown>>;
};

export function useGridArrayControl(
  props: RendererProps<ControlElement>,
  input: GridArrayBinding,
  detailButtons: RowDetailButtons,
  frameworkGridProps: () => Record<string, unknown>,
) {
  const form = useJsonForms();
  const columnPresentation = useTableColumnPresentation(input.control);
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
  const baseGridOptions = computed<GridOptions>(() => props.uischema?.options?.agGridOptions ?? {});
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

  const rowColumnOptions = ({ valueGetter }: ColDef, rowBound: boolean): ColDef =>
    rowBound ? { valueGetter: valueGetter ?? (({ data }) => gridRowValue(data)) } : {};

  const columnValueOptions = (
    { schema, ui, rowBound }: ReturnType<typeof gridCellBinding>,
    summary: ReturnType<typeof labelCellSummary>,
    defaults: ColDef,
  ): ColDef => {
    if (summary) {
      return {
        filter: defaults.filter ?? 'agTextColumnFilter',
        valueGetter: defaults.valueGetter ?? summaryValueGetter(summary),
      };
    }
    const file =
      fileControlTester({ ...ui, scope: '#' }, schema, {
        rootSchema: rootSchema.value,
        config: config.value,
      }) >= 0;
    return { ...fileColumnOptions(file, defaults), ...rowColumnOptions(defaults, rowBound) };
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
      const binding = gridCellBinding(columnControl, field, scope);
      const { rowBound, schema: cellSchema } = binding;
      const heading = { ...column, scope: rowBound ? '#' : scope };
      const summary = labelCellSummary(binding.ui.options?.summary);
      const cellRendererSelector = (
        params: ICellRendererParams,
      ): CellRendererSelectorResult | undefined =>
        params.node.group
          ? undefined
          : {
              component: 'DispatchCellRenderer',
              params: {
                propertyName: field,
                rowBound,
                control: input.control,
                sourceIndex,
                columnLabel,
              },
            };
      return {
        headerName: columnPresentation.title(heading, cellSchema.title ?? startCase(field)),
        autoHeight: true,
        ...columnValueOptions(binding, summary, defaults),
        ...rendererDefaults(native, defaults, cellRendererSelector, !!summary),
        ...native,
        ...requiredColumnHeader(native, defaults, columnPresentation.showRequiredMarker(heading)),
        editable: nativeEditing.allowEdit(native, defaults),
      };
    });
    const result = showDragColumn.value ? withDragColumn(columns) : columns;
    return detail.options.value ? [...result, gridDetailColumn(detail, detailButtons)] : result;
  });

  const columnLabels = computed(
    () =>
      new Map(
        gridLeaves(columnDefs.value).map((column) => [
          column.colId ?? column.field,
          column.headerName,
        ]),
      ),
  );
  const columnLabel = (id: string) => columnLabels.value.get(id);

  const gridProps = computed((previous: Record<string, unknown> | undefined) => {
    const next = frameworkGridProps();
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
          (gridProps.value as GridOptions).onCellEditingStarted ?? baseOptions.onCellEditingStarted;
        notify?.(event);
      },
      onCellEditingStopped(event) {
        nativeEditing.stop(event);
        const notify =
          (gridProps.value as GridOptions).onCellEditingStopped ?? baseOptions.onCellEditingStopped;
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
  function restoreRemovalFocus(event?: Event) {
    event?.preventDefault();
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

  function addButtonClick() {
    if (!canAdd.value) return;
    paging.addAndReveal(
      () => {
        const { path, schema, rootSchema } = input.control.value;
        input.addItem(path, createArrayItemValue(schema, rootSchema))();
      },
      () => canAdd.value,
    );
  }

  return {
    ...paging,
    addButtonClick,
    panel,
    onGridReady,
    gridApi,
    gridHost,
    detail,
    highlight,
    selectGridRow,
    modelUpdated,
    canAdd,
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
}
