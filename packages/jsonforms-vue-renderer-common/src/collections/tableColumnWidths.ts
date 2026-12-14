import { computed, ref, watch, type CSSProperties } from 'vue';
import type { TableColumn } from './tableSummaries';

export function columnWidthBounds(column: TableColumn, initial = 180) {
  const min = column.minWidth ?? Math.min(48, column.maxWidth ?? 48, column.width ?? 48);
  const max = Math.max(min, column.maxWidth ?? Math.max(2000, initial, column.width ?? 0));
  return { min, max };
}

function constrainWidth(column: TableColumn, width: number) {
  const { min, max } = columnWidthBounds(column, width);
  return Math.min(max, Math.max(min, width));
}

export function useTableColumnWidths(columns: () => TableColumn[], actionWidth: () => number) {
  const widths = ref(new Map<string, number>());
  watch(
    () => JSON.stringify(columns()),
    () => widths.value.clear(),
  );

  const fixed = computed(
    () =>
      widths.value.size > 0 ||
      columns().some((column) => column.width || column.minWidth || column.maxWidth),
  );
  const width = (column: TableColumn) =>
    widths.value.get(column.field) ?? constrainWidth(column, column.width ?? 180);
  const tableStyle = computed<CSSProperties | undefined>(() => {
    if (!fixed.value || columns().length === 0) return undefined;
    const size = columns().reduce((sum, column) => sum + width(column), actionWidth());
    return { tableLayout: 'fixed', width: `${size}px`, minWidth: `${size}px` };
  });

  function resize(column: TableColumn, nextWidth: number, table: HTMLTableElement) {
    if (!fixed.value) {
      for (const cell of Array.from(table.tHead?.rows[0]?.cells ?? [])) {
        const candidate = columns().find(({ field }) => field === cell.dataset.tableColumn);
        if (!candidate) continue;
        widths.value.set(
          candidate.field,
          Math.max(1, Math.round(cell.getBoundingClientRect().width)),
        );
      }
    }
    widths.value.set(column.field, nextWidth);
  }

  return { fixed, width, tableStyle, resize };
}
