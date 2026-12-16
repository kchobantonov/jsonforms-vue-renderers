import { getEncodedFileNames } from '@chobantonov/jsonforms-vue-extended-renderers';
import { authoredReferenceSchema } from '@chobantonov/jsonforms-vue-renderer-common';
import { Resolve, type JsonSchema, type StatePropsOfArrayControl } from '@jsonforms/core';
import type { ColDef, ColGroupDef, SuppressKeyboardEventParams } from 'ag-grid-community';
import { resolveTableCellUiSchema } from '../overrides/ArrayTableRenderer';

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

export function gridCellBinding(
  control: Pick<StatePropsOfArrayControl, 'schema' | 'rootSchema' | 'uischema'>,
  field: string,
  scope?: string,
) {
  const rowBound = scope === '#' || field === '';
  const ui = resolveTableCellUiSchema(control, field, rowBound);
  const schema = rowBound
    ? control.schema
    : (Resolve.schema(control.schema, ui.scope, control.rootSchema) ??
      control.schema.properties?.[field] ??
      control.schema);
  return { rowBound, ui, schema, authoredSchema: authoredReferenceSchema(control.schema, ui) };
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

export function fileColumnOptions(isFile: boolean, defaultColumn?: ColDef): ColDef {
  if (!isFile) return {};
  const { filter, filterValueGetter, getQuickFilterText, comparator } = defaultColumn ?? {};
  return {
    filter: filter ?? 'agTextColumnFilter',
    filterValueGetter:
      filterValueGetter ??
      (({ column, getValue }) => getEncodedFileNames(getValue(column.getColId()))),
    getQuickFilterText:
      getQuickFilterText ??
      (({ api, column, node }) =>
        getEncodedFileNames(api.getCellValue({ rowNode: node, colKey: column }))),
    comparator:
      comparator ??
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
