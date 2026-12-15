import {
  collectionPageIssues,
  resolveArrayPagination,
  resolvePageChoices,
  resolvePageSize,
  usePendingEdits,
  type CollectionPagerProps,
  type RowDetailState,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { useJsonForms } from '@jsonforms/vue';
import type { GridApi, GridOptions } from 'ag-grid-community';
import { computed, nextTick, ref, watch, type Ref } from 'vue';

interface GridTableControl {
  data?: unknown;
  path: string;
  config?: unknown;
  uischema: ControlElement;
}

export function useGridTablePages(
  control: Ref<GridTableControl>,
  native: Ref<GridOptions>,
  grid: Ref<GridApi | null>,
  detail?: RowDetailState,
  expand?: () => void,
) {
  const form = useJsonForms();
  const pending = usePendingEdits(form);
  const settings = computed(() =>
    resolveArrayPagination(control.value.uischema.options?.pagination, control.value.config),
  );
  const enabled = computed(() => native.value.pagination ?? settings.value !== false);
  const initialSize = computed(() =>
    resolvePageSize(
      native.value.paginationPageSize === undefined
        ? settings.value
        : { pageSize: native.value.paginationPageSize },
    ),
  );
  const page = ref(0);
  const pageSize = ref(initialSize.value);
  const displayedKeys = ref<string[]>([]);
  const pageSizes = computed(() => {
    const selector = native.value.paginationPageSizeSelector;
    if (!enabled.value || selector === false) return [];
    const override = selector === true ? [20, 50, 100] : selector;
    return resolvePageChoices(
      override ? { pageSizeOptions: override } : settings.value,
      pageSize.value,
    );
  });
  const gridPagination = computed(() => ({
    pagination: enabled.value,
    paginationPageSize: pageSize.value,
    paginationPageSizeSelector: pageSizes.value.length ? pageSizes.value : false,
    suppressPaginationPanel: true,
  }));
  const offPageIssues = computed(() => {
    const visible = enabled.value
      ? collectionPageIssues(
          form.core,
          control.value.path,
          displayedKeys.value,
          pageSize.value,
        ).filter((issue) => issue.page !== page.value)
      : [];
    const filtered = detail?.issues.value.filter(({ name }) => !displayedKeys.value.includes(name));
    const firstHidden = filtered?.[0];
    if (!firstHidden) return visible;
    return [
      ...visible,
      {
        page: -1,
        name: firstHidden.name,
        count: filtered.reduce((count, issue) => count + issue.count, 0),
      },
    ];
  });
  const pagerProps = computed<CollectionPagerProps>(() => ({
    page: page.value,
    pageCount: enabled.value
      ? Math.max(1, Math.ceil(displayedKeys.value.length / pageSize.value))
      : 1,
    pageSize: pageSize.value,
    pageSizes: pageSizes.value,
    total: displayedKeys.value.length,
    issues: offPageIssues.value,
  }));

  let added: { path: string; index: number; filtersCleared?: boolean } | undefined;

  function syncPage(api: GridApi) {
    page.value = api.paginationGetCurrentPage();
  }

  function syncRows(api: GridApi) {
    displayedKeys.value = Array.from({ length: api.paginationGetRowCount() }, (_, index) => {
      const item = api.getDisplayedRowAtIndex(index);
      return item && item.sourceRowIndex >= 0 ? String(item.sourceRowIndex) : '';
    });
    if (!added) return;
    if (added.path !== control.value.path) {
      added = undefined;
      return;
    }
    const index = displayedKeys.value.indexOf(String(added.index));
    if (index !== -1) {
      added = undefined;
      if (enabled.value) api.paginationGoToPage(Math.floor(index / pageSize.value));
      api.ensureIndexVisible(index);
      return;
    }
    // Wait for AG Grid to receive the new array before deciding that a filter
    // excludes the appended row. Removing these filters makes Add reveal it.
    if (
      !added.filtersCleared &&
      (api.getGridOption('rowData')?.length ?? 0) > added.index &&
      (api.isColumnFilterPresent() || api.isQuickFilterPresent())
    ) {
      added.filtersCleared = true;
      api.setFilterModel(null);
      api.setGridOption('quickFilterText', '');
    }
  }

  watch([initialSize, enabled, () => control.value.path], () => {
    pageSize.value = initialSize.value;
    page.value = 0;
    grid.value?.paginationGoToFirstPage();
  });

  async function navigate(action: (api: GridApi) => void) {
    const scope = control.value.path;
    const api = grid.value;
    if (
      !api ||
      !enabled.value ||
      !(await pending.resolve()) ||
      api !== grid.value ||
      scope !== control.value.path
    )
      return;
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
  async function revealRow(name: string, includeFiltered: boolean) {
    const scope = control.value.path;
    const api = grid.value;
    const source = Number(name);
    const data = control.value.data;
    if (!api || !Array.isArray(data) || source < 0 || source >= data.length) return;
    const item = data[source];
    const current = () => {
      const next = control.value.data;
      return (
        api === grid.value &&
        scope === control.value.path &&
        Array.isArray(next) &&
        source < next.length &&
        Object.is(item, next[source])
      );
    };
    if (!(await pending.resolve()) || !current()) return;
    expand?.();
    await nextTick();
    if (!current()) return;
    const displayedIndex = () => {
      for (let i = 0; i < api.getDisplayedRowCount(); i++) {
        if (api.getDisplayedRowAtIndex(i)?.sourceRowIndex === source) return i;
      }
      return -1;
    };
    let index = displayedIndex();
    if (index === -1 && includeFiltered && !detail?.options.value) {
      api.setFilterModel(null);
      api.setGridOption('quickFilterText', '');
      await nextTick();
      if (!current()) return;
      // Vue receives model-updated asynchronously. Read the grid's current
      // model here so focus does not depend on the last rendered pager snapshot.
      index = displayedIndex();
    }
    if (index !== -1) {
      if (enabled.value) api.paginationGoToPage(Math.floor(index / pageSize.value));
      api.ensureIndexVisible(index);
      const firstColumn = api.getAllDisplayedColumns()[0];
      if (firstColumn) api.setFocusedCell(index, firstColumn);
    }
    await detail?.select(Number(name), true);
  }
  const revealIssue = (name: string) => revealRow(name, false);
  const revealFirstError = (index: number) => revealRow(String(index), true);
  async function addAndReveal(add: () => void, canAdd: () => boolean) {
    const scope = control.value.path;
    if (!(await pending.resolve()) || control.value.path !== scope || !canAdd()) return;
    const data = control.value.data;
    const index = Array.isArray(data) ? data.length : 0;
    added = { path: scope, index };
    add();
    await nextTick();
    const updated = control.value.data;
    if (control.value.path === scope && Array.isArray(updated) && updated.length > index)
      expand?.();
  }

  return {
    gridPagination,
    pagerProps,
    syncPage,
    syncRows,
    goToPage,
    changePageSize,
    revealIssue,
    revealFirstError,
    addAndReveal,
  };
}
