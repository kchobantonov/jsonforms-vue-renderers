import type { ControlElement } from '@jsonforms/core';
import { computed, nextTick, type Ref } from 'vue';
import { resolveArrayPagination, useCollectionPages } from './collectionPages';
import { usePendingEdits } from '../interaction/pendingEdits';
import { useArrayPanelState } from './arrayPanel';
import { useRowDetails } from './rowDetails';

interface TableControl {
  data?: unknown;
  path: string;
  config?: unknown;
  uischema: ControlElement;
}

export function useArrayTablePages(
  control: Ref<TableControl>,
  tableRoot: () => HTMLElement | undefined,
  openDetails?: (index: number, trigger?: HTMLElement) => void,
  expand?: () => void,
) {
  const path = computed(() => control.value.path);
  const entries = computed(() => (Array.isArray(control.value.data) ? control.value.data : []));
  const keys = computed(() => entries.value.map((_, index) => String(index)));
  const pagination = computed(() =>
    resolveArrayPagination(control.value.uischema.options?.pagination, control.value.config),
  );
  const pending = usePendingEdits();
  const focusRow = (name: string) => {
    const row = tableRoot()?.querySelector<HTMLElement>(`[data-array-table-row="${name}"]`);
    row?.focus();
    openDetails?.(Number(name), row ?? undefined);
  };
  const pages = useCollectionPages(keys, pagination, path, pending.resolve, focusRow);
  const visibleRows = computed(() => pages.visibleKeys.value.map(Number));
  const pagerProps = computed(() => ({
    page: pages.page.value,
    pageCount: pages.pageCount.value,
    pageSize: pages.pageSize.value,
    pageSizes: pages.pageSizes.value,
    issues: pages.issues.value,
    total: entries.value.length,
  }));

  async function addAndReveal(add: () => void) {
    const scope = path.value;
    if (!(await pending.resolve()) || path.value !== scope) return;
    const previous = entries.value.length;
    add();
    await nextTick();
    if (path.value === scope && entries.value.length > previous) {
      expand?.();
      pages.revealIndex(previous);
    }
  }

  async function revealFirstError(index: number) {
    const scope = path.value;
    const item = entries.value[index];
    if (
      !(await pending.resolve()) ||
      path.value !== scope ||
      index >= entries.value.length ||
      !Object.is(item, entries.value[index])
    )
      return;
    expand?.();
    pages.revealIndex(index);
    await nextTick();
    if (path.value === scope) focusRow(String(index));
  }

  return { ...pages, visibleRows, pagerProps, addAndReveal, revealFirstError };
}

export function useArrayTableRows(
  control: Parameters<typeof useRowDetails>[0],
  tableRoot: () => HTMLElement | undefined,
) {
  const panel = useArrayPanelState(control);
  const detail = useRowDetails(control);
  const pages = useArrayTablePages(
    control,
    tableRoot,
    (index, trigger) => detail.select(index, true, trigger),
    panel.expand,
  );
  const isCurrentRow = (index: number) =>
    detail.visible.value && detail.selectedIndex.value === index;
  return { ...pages, panel, detail, isCurrentRow };
}
