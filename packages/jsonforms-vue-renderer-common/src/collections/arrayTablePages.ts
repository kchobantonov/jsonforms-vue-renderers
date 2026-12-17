import type { ControlElement } from '@jsonforms/core';
import type { Ref } from 'vue';
import { useArrayCollectionPages } from './arrayCollectionPages';
import { useArrayPanelState } from './arrayPanel';
import { useRowDetails, type RowDetailState } from './rowDetails';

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
  trackRow?: RowDetailState['trackRow'],
) {
  const focusRow = (name: string) => {
    const row = tableRoot()?.querySelector<HTMLElement>(`[data-array-table-row="${name}"]`);
    row?.focus();
    openDetails?.(Number(name), row ?? undefined);
  };
  const { visibleIndices: visibleRows, ...pages } = useArrayCollectionPages(
    control,
    true,
    focusRow,
    expand,
    trackRow,
  );
  return { ...pages, visibleRows };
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
    detail.trackRow,
  );
  const isCurrentRow = (index: number) =>
    detail.visible.value && detail.selectedIndex.value === index;
  return { ...pages, panel, detail, isCurrentRow };
}
