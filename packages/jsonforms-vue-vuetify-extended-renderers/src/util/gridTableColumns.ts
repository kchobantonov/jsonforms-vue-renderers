import { getEncodedFileNames } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { JsonSchema } from '@jsonforms/core';
import type { ColDef, ColGroupDef, SuppressKeyboardEventParams } from 'ag-grid-community';

type GridLeaf = ColDef & { scope?: string };
export type GridColumn = GridLeaf | ColGroupDef;

export function gridLeaves(columns: GridColumn[]): GridLeaf[] {
  return columns.flatMap((column) =>
    'children' in column ? gridLeaves(column.children) : [column],
  );
}

export function mapGridColumns(
  columns: GridColumn[],
  leaf: (column: GridLeaf) => ColDef,
): GridColumn[] {
  return columns.map((column) =>
    'children' in column
      ? { ...column, children: mapGridColumns(column.children, leaf) }
      : leaf(column),
  );
}

export function isFormColumn(
  column: GridLeaf,
  schema: JsonSchema,
): column is GridLeaf & { field: string } {
  const { field } = column;
  if (typeof field !== 'string') return false;
  if (column.scope === '#') return true;
  if (schema.type !== 'object') return field === '';
  return Object.prototype.hasOwnProperty.call(schema.properties ?? {}, field);
}

export function withDragColumn(columns: GridColumn[]): GridColumn[] {
  if (!columns.length || gridLeaves(columns).some((column) => column.rowDrag)) return columns;
  return [
    {
      headerName: '',
      rowDrag: true,
      suppressMovable: true,
      sortable: false,
      filter: false,
      resizable: false,
      width: 36,
    },
    ...columns,
  ];
}

export function fileColumnOptions(defaultColumn?: ColDef): ColDef {
  return {
    filter: defaultColumn?.filter ?? 'agTextColumnFilter',
    filterValueGetter:
      defaultColumn?.filterValueGetter ??
      (({ column, getValue }) => getEncodedFileNames(getValue(column.getColId()))),
    comparator:
      defaultColumn?.comparator ??
      ((left, right) => getEncodedFileNames(left).localeCompare(getEncodedFileNames(right))),
  };
}

function keepClearKeys({ event }: SuppressKeyboardEventParams) {
  const target = event.target;
  const clearButton = '[data-jsonforms-text-clear], [data-jsonforms-primitive-clear]';
  if (target instanceof HTMLButtonElement && target.matches(clearButton)) {
    return event.key === 'Enter' || event.key === ' ' || (event.key === 'Tab' && event.shiftKey);
  }
  return (
    target instanceof HTMLInputElement &&
    event.key === 'Tab' &&
    !event.shiftKey &&
    !!target.closest('.v-field, .jsonforms-primitive-presence')?.querySelector(clearButton)
  );
}

export function rendererDefaults(
  native: ColDef,
  defaults: ColDef | undefined,
  selector: ColDef['cellRendererSelector'],
  summary: boolean,
): ColDef {
  const hasRenderer = (column?: ColDef) =>
    column?.cellRenderer !== undefined || column?.cellRendererSelector !== undefined;
  if (hasRenderer(native) || hasRenderer(defaults)) return {};
  return {
    cellRendererSelector: selector,
    suppressKeyboardEvent: defaults?.suppressKeyboardEvent ?? keepClearKeys,
    cellRendererParams:
      defaults?.cellRendererParams ??
      (summary
        ? {
            deferRender: false,
            suppressMouseEventHandling: ({ event }: { event: MouseEvent }) =>
              event.target instanceof Element && !!event.target.closest('button, a'),
          }
        : { deferRender: true }),
  };
}
