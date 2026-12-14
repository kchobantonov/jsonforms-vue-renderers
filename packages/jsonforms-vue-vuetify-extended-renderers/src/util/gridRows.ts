import type { GetRowIdFunc } from 'ag-grid-community';
import uniqueId from 'lodash/uniqueId';
import { computed, toRaw } from 'vue';

const gridSource = Symbol('grid row source');
type WrappedGridRow = { [gridSource]: unknown };

interface GridRow {
  source: unknown;
  view: object;
  id: string;
  wrapped: boolean;
}

const isObject = (value: unknown): value is object => typeof value === 'object' && value !== null;
const objectRow = (value: unknown) => (isObject(value) ? toRaw(value) : undefined);
const isWrapped = (row: unknown): row is WrappedGridRow => isObject(row) && gridSource in row;

export function gridRowValue(row: unknown) {
  return isWrapped(row) ? row[gridSource] : row;
}

function uniqueObjectRows<T>(rows: readonly T[], source: (row: T) => unknown) {
  const unique = new Map<object, T>();
  const repeated = new Set<object>();
  for (const row of rows) {
    const object = objectRow(source(row));
    if (!object || repeated.has(object)) continue;
    if (unique.delete(object)) repeated.add(object);
    else unique.set(object, row);
  }
  return unique;
}

function reusableSlot(
  previous: GridRow | undefined,
  reserved: Set<GridRow | undefined>,
  source: unknown,
  sameLength: boolean,
): GridRow | undefined {
  if (previous && !reserved.has(previous) && (sameLength || Object.is(previous.source, source))) {
    return previous;
  }
}

function rowView(source: unknown, object: object | undefined, wrapped: boolean) {
  if (object && !wrapped) return object;
  // AG Grid needs a different object for every occurrence. Copying the row
  // fields keeps native column field lookup working for repeated objects.
  return Object.assign(Array.isArray(object) ? [...object] : { ...object }, {
    [gridSource]: source,
  });
}

export function useGridRows(rows: () => unknown) {
  const ids = new WeakMap<object, string>();
  const entries = computed<GridRow[]>((previous = []) => {
    const values = rows();
    if (!Array.isArray(values)) return [];
    const currentObjects = uniqueObjectRows(values, (value) => value);
    const previousObjects = uniqueObjectRows(previous, (row) => row.source);
    const retained = values.map((value) => {
      const object = objectRow(value);
      return object && currentObjects.has(object) ? previousObjects.get(object) : undefined;
    });
    const reserved = new Set(retained);
    const sameLength = previous.length === values.length;

    return values.map((value, index) => {
      const object = objectRow(value);
      const source = object ?? value;
      const prior = retained[index] ?? reusableSlot(previous[index], reserved, source, sameLength);
      const wrapped = !object || !currentObjects.has(object);
      if (prior && prior.wrapped === wrapped && Object.is(prior.source, source)) return prior;
      const id = prior?.id ?? uniqueId('row-');
      const view = rowView(source, object, wrapped);
      ids.set(view, id);
      return { source, view, id, wrapped };
    });
  });

  const gridRows = computed(() => entries.value.map((row) => row.view));
  const indexes = computed(() => new Map(entries.value.map(({ id }, index) => [id, index])));
  const sourceIndex = (id: string | undefined) =>
    id === undefined ? undefined : indexes.value.get(id);
  const getRowId: GetRowIdFunc = ({ data }) => {
    const row = toRaw(data);
    const id = ids.get(row) ?? uniqueId('row-');
    ids.set(row, id);
    return id;
  };
  return { gridRows, getRowId, sourceIndex };
}
