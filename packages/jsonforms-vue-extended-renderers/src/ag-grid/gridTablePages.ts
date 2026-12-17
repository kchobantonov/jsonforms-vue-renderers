import {
  collectionPageIssues,
  hasValidationAtOrBelow,
  resolveArrayPagination,
  resolvePageChoices,
  resolvePageSize,
  usePendingEdits,
  type CollectionPagerProps,
  type RowDetailState,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { useJsonForms } from '@jsonforms/vue';
import type { Column, GridApi, GridOptions } from 'ag-grid-community';
import { computed, nextTick, ref, watch, type Ref } from 'vue';

interface GridTableControl {
  data?: unknown;
  path: string;
  config?: unknown;
  uischema: ControlElement;
}

interface AddedGridRow {
  locate: () => number | undefined;
  focusOnReveal?: boolean;
}

function clearGridFilters(api: GridApi) {
  api.setFilterModel(null);
  api.setGridOption('quickFilterText', '');
}

function rowHiddenByGridFilters(api: GridApi, index: number) {
  // Wait for AG Grid to receive the new array before checking its filters.
  return (
    (api.getGridOption('rowData')?.length ?? 0) > index &&
    (api.isColumnFilterPresent() || api.isQuickFilterPresent())
  );
}

function displayedRowIndex(api: GridApi, source: number) {
  for (let index = 0; index < api.getDisplayedRowCount(); index++) {
    if (api.getDisplayedRowAtIndex(index)?.sourceRowIndex === source) return index;
  }
  return -1;
}

export function useGridTablePages(
  control: Ref<GridTableControl>,
  native: Ref<GridOptions>,
  grid: Ref<GridApi | null>,
  detail: RowDetailState,
  expand: () => void,
) {
  const form = useJsonForms();
  const pending = usePendingEdits(form);
  const settings = computed(() =>
    resolveArrayPagination(control.value.uischema.options?.pagination, control.value.config),
  );
  const enabled = computed(() => native.value.pagination ?? settings.value !== false);
  const sizeSelector = computed(() => native.value.paginationPageSizeSelector);
  const manualPageSize = computed(
    () => enabled.value && !native.value.paginationAutoPageSize && sizeSelector.value !== false,
  );
  const initialSize = computed(() =>
    resolvePageSize(
      native.value.paginationPageSize === undefined
        ? settings.value
        : { pageSize: native.value.paginationPageSize },
    ),
  );
  const page = ref(0);
  const pageSize = ref(initialSize.value);
  const visiblePageSize = ref(initialSize.value);
  const pageCount = ref(1);
  const displayedKeys = ref<string[]>([]);
  const pageSizes = computed(() => {
    if (!manualPageSize.value) return [];
    const selector = sizeSelector.value;
    const override = selector === true ? [20, 50, 100] : selector;
    return resolvePageChoices(
      override ? { pageSizeOptions: override } : settings.value,
      visiblePageSize.value,
      initialSize.value,
    );
  });
  const gridPagination = computed(() => ({
    pagination: enabled.value,
    paginationPageSize: pageSize.value,
    paginationPageSizeSelector: pageSizes.value.length ? pageSizes.value : false,
    suppressPaginationPanel: true,
  }));
  const pageIssues = computed(() =>
    enabled.value
      ? collectionPageIssues(
          form.core,
          control.value.path,
          displayedKeys.value,
          visiblePageSize.value,
        ).filter((issue) => issue.page !== page.value)
      : [],
  );
  const filteredIssue = computed(() => {
    const data = control.value.data;
    if (!Array.isArray(data)) return;
    const displayed = new Set(displayedKeys.value);
    const hiddenKeys = Array.from({ length: data.length }, (_, index) => String(index)).filter(
      (key) => !displayed.has(key),
    );
    if (!hiddenKeys.length) return;
    const [filtered] = collectionPageIssues(
      form.core,
      control.value.path,
      hiddenKeys,
      hiddenKeys.length,
    );
    if (filtered) return { ...filtered, page: -1 };
  });
  const pagerProps = computed<CollectionPagerProps>(() => ({
    page: page.value,
    pageCount: enabled.value ? pageCount.value : 1,
    pageSize: visiblePageSize.value,
    pageSizes: pageSizes.value,
    total: displayedKeys.value.length,
    issues: filteredIssue.value ? [...pageIssues.value, filteredIssue.value] : pageIssues.value,
  }));

  let added: AddedGridRow | undefined;
  const addedHidden = ref(false);

  function syncPage(api: GridApi) {
    const previousSize = visiblePageSize.value;
    const first = page.value * previousSize;
    page.value = api.paginationGetCurrentPage();
    pageCount.value = Math.max(1, api.paginationGetTotalPages());
    visiblePageSize.value = Math.max(1, api.paginationGetPageSize());
    if (
      enabled.value &&
      api.getGridOption('paginationAutoPageSize') &&
      previousSize !== visiblePageSize.value
    ) {
      api.paginationGoToPage(Math.floor(first / visiblePageSize.value));
    }
  }

  function scrollToRow(api: GridApi, index: number) {
    if (enabled.value) {
      api.paginationGoToPage(Math.floor(index / Math.max(1, api.paginationGetPageSize())));
    }
    api.ensureIndexVisible(index);
  }

  function invalidColumn(api: GridApi, source: number) {
    const { path } = control.value;
    const itemPath = [...(path ? path.split('.') : []), String(source)];
    return api.getAllDisplayedColumns().find((column) => {
      const { field } = column.getColDef();
      return field && hasValidationAtOrBelow(form.core, [...itemPath, field]);
    });
  }

  function focusRow(api: GridApi, index: number, target?: Column) {
    if (index === -1) return;
    scrollToRow(api, index);
    const column = target ?? api.getAllDisplayedColumns()[0];
    if (!column) return;
    api.ensureColumnVisible(column);
    api.setFocusedCell(index, column);
  }

  function revealAddedRow(api: GridApi) {
    const source = added?.locate();
    if (source === undefined) {
      added = undefined;
      addedHidden.value = false;
      return;
    }
    const index = displayedKeys.value.indexOf(String(source));
    if (index === -1) {
      addedHidden.value = rowHiddenByGridFilters(api, source);
      return;
    }
    const focus = added?.focusOnReveal;
    added = undefined;
    addedHidden.value = false;
    if (focus) focusRow(api, index);
    else scrollToRow(api, index);
  }

  async function revealFilteredAddition() {
    const row = added;
    const api = grid.value;
    if (!row || !api || !(await pending.resolve())) return;
    if (!isCurrentAddition(row, api)) return;
    row.focusOnReveal = true;
    clearGridFilters(api);
    syncRows(api);
  }

  function isCurrentAddition(row: AddedGridRow, api: GridApi) {
    return added === row && grid.value === api && row.locate() !== undefined;
  }

  function syncRows(api: GridApi) {
    displayedKeys.value = Array.from({ length: api.paginationGetRowCount() }, (_, index) => {
      const item = api.getDisplayedRowAtIndex(index);
      return item && item.sourceRowIndex >= 0 ? String(item.sourceRowIndex) : '';
    });
    revealAddedRow(api);
  }

  watch([initialSize, enabled, () => control.value.path], () => {
    pageSize.value = initialSize.value;
    page.value = 0;
    grid.value?.paginationGoToFirstPage();
  });

  async function navigate(action: (api: GridApi) => void) {
    const scope = control.value.path;
    const current = () => (enabled.value && scope === control.value.path ? grid.value : null);
    const api = current();
    if (!api || !(await pending.resolve()) || api !== current()) return;
    action(api);
  }

  const goToPage = (next: number) => navigate((api) => api.paginationGoToPage(next));
  const changePageSize = (size: number) =>
    navigate((api) => {
      if (!pageSizes.value.includes(size)) return;
      const first = api.paginationGetCurrentPage() * api.paginationGetPageSize();
      pageSize.value = size;
      api.setGridOption('paginationPageSize', size);
      api.paginationGoToPage(Math.floor(first / size));
    });
  function readTrackedRow(api: GridApi, locate: () => number | undefined) {
    const source = locate();
    if (source !== undefined) return { source, index: displayedRowIndex(api, source) };
  }

  async function resolveDisplayedRow(api: GridApi, locate: () => number | undefined) {
    const row = readTrackedRow(api, locate);
    if (row?.index === -1 && !detail.options.value) {
      clearGridFilters(api);
      await nextTick();
      // Vue receives model-updated asynchronously. Read the grid's current
      // model here so focus does not depend on the last rendered pager snapshot.
      return readTrackedRow(api, locate);
    }
    return row;
  }

  function gridRowLookup(api: GridApi, source: number) {
    const track = detail.trackRow(source);
    return () => {
      if (api !== grid.value) return;
      const index = track?.();
      if (index === undefined) return;
      if (collectionPageIssues(form.core, control.value.path, [String(index)], 1).length) {
        return index;
      }
    };
  }

  async function focusTrackedRow(api: GridApi, locate: () => number | undefined) {
    const row = await resolveDisplayedRow(api, locate);
    if (!row || locate() !== row.source) return;
    focusRow(api, row.index, invalidColumn(api, row.source));
    await detail.select(row.source, true);
  }

  async function revealRow(source: number) {
    const api = grid.value;
    if (!api) return;
    const locate = gridRowLookup(api, source);
    if (locate() === undefined || !(await pending.resolve()) || locate() === undefined) return;
    expand();
    await nextTick();
    await focusTrackedRow(api, locate);
  }
  const revealIssue = (name: string) => revealRow(Number(name));
  function trackAddition(index: number) {
    const locate = detail.trackRow(index);
    if (!locate) return;
    added = { locate };
    // The model event can run before Vue finishes flushing the Add.
    if (grid.value) syncRows(grid.value);
  }

  async function addAndReveal(add: () => void, canAdd: () => boolean) {
    const scope = control.value.path;
    if (!(await pending.resolve()) || control.value.path !== scope || !canAdd()) return;
    const data = control.value.data;
    const index = Array.isArray(data) ? data.length : 0;
    add();
    await nextTick();
    const updated = control.value.data;
    if (control.value.path !== scope || !Array.isArray(updated) || updated.length <= index) return;
    expand();
    trackAddition(index);
  }

  return {
    gridPagination,
    pagerProps,
    syncPage,
    syncRows,
    goToPage,
    changePageSize,
    revealIssue,
    revealFirstError: revealRow,
    addAndReveal,
    addedHidden,
    revealFilteredAddition,
  };
}
