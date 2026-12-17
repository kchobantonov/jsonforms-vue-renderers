import type { GetRowIdFunc } from 'ag-grid-community';
import uniqueId from 'lodash/uniqueId';
import { computed, toRaw } from 'vue';

const gridSource = Symbol('grid row source');
const negativeZero = Symbol('negative zero grid row');
type WrappedGridRow = { [gridSource]: unknown };

interface GridRow {
  source: unknown;
  view: object;
  id: string;
  wrapped: boolean;
}

interface GridRows {
  values: unknown[];
  entries: GridRow[];
}

type ScopedRowUpdate = (previous: unknown[], current: unknown[], index: number) => boolean;

const isObject = (value: unknown): value is object => typeof value === 'object' && value !== null;
const objectRow = (value: unknown) => (isObject(value) ? toRaw(value) : undefined);
const rowIdentity = (source: unknown) =>
  Object.is(source, -0) ? negativeZero : (objectRow(source) ?? source);
const isWrapped = (row: unknown): row is WrappedGridRow => isObject(row) && gridSource in row;

export function gridRowValue(row: unknown) {
  return isWrapped(row) ? row[gridSource] : row;
}

function uniqueRows<T>(rows: readonly T[], source: (row: T) => unknown) {
  const unique = new Map<unknown, T>();
  const repeated = new Set<unknown>();
  for (const row of rows) {
    const key = rowIdentity(source(row));
    if (repeated.has(key)) continue;
    if (unique.delete(key)) repeated.add(key);
    else unique.set(key, row);
  }
  return unique;
}

function rowView(source: unknown, object: object | undefined, wrapped: boolean) {
  if (object && !wrapped) return object;
  // AG Grid needs a different object for every occurrence. Copying the row
  // fields keeps native column field lookup working for repeated objects.
  return Object.assign(Array.isArray(object) ? [...object] : { ...object }, {
    [gridSource]: source,
  });
}

function reusableSlot(
  previous: GridRows | undefined,
  values: unknown[],
  index: number,
  reserved: Set<GridRow | undefined>,
  isScopedRowUpdate: ScopedRowUpdate,
) {
  if (!previous) return;
  const slot = previous.entries[index];
  // Only a table edit can prove that a newly allocated row still occupies
  // the same logical slot. A host replacement needs a retained identity.
  if (slot && !reserved.has(slot) && isScopedRowUpdate(previous.values, values, index)) return slot;
}

export function useGridRows(rows: () => unknown, isScopedRowUpdate: ScopedRowUpdate) {
  const ids = new WeakMap<object, string>();
  const state = computed<GridRows>((previous) => {
    const values = rows();
    if (!Array.isArray(values)) return { values: [], entries: [] };
    const currentRows = uniqueRows(values, (value) => value);
    const previousRows = uniqueRows(previous?.entries ?? [], (row) => row.source);
    const retained = values.map((value) => {
      const key = rowIdentity(value);
      return currentRows.has(key) ? previousRows.get(key) : undefined;
    });
    const reserved = new Set(retained);

    const entries = values.map((value, index) => {
      const object = objectRow(value);
      const source = object ?? value;
      const prior =
        retained[index] ?? reusableSlot(previous, values, index, reserved, isScopedRowUpdate);
      const wrapped = !object || !currentRows.has(object);
      if (prior && prior.wrapped === wrapped && Object.is(prior.source, source)) return prior;
      const id = prior?.id ?? uniqueId('row-');
      const view = rowView(source, object, wrapped);
      ids.set(view, id);
      return { source, view, id, wrapped };
    });
    return { values, entries };
  });

  const gridRows = computed(() => state.value.entries.map((row) => row.view));
  const indexes = computed(() => new Map(state.value.entries.map(({ id }, index) => [id, index])));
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
