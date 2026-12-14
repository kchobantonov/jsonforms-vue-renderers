import type { GetRowIdFunc } from 'ag-grid-community';
import uniqueId from 'lodash/uniqueId';
import { computed, toRaw, watch } from 'vue';

const primitive = Symbol('primitive grid row');
type PrimitiveGridRow = { [primitive]: { id: string; value: unknown } };

const isObject = (value: unknown): value is object => typeof value === 'object' && value !== null;
const objectRow = (value: unknown) => (isObject(value) ? toRaw(value) : undefined);
const isPrimitiveRow = (row: unknown): row is PrimitiveGridRow => isObject(row) && primitive in row;

export function gridRowValue(row: unknown) {
  return isPrimitiveRow(row) ? row[primitive].value : row;
}

export function useGridRows(rows: () => unknown) {
  let ids = new WeakMap<object, string>();
  const getObjectId = (row: object) => {
    const id = ids.get(row) ?? uniqueId('object-');
    ids.set(row, id);
    return id;
  };

  watch(
    rows,
    (next, previous) => {
      const previousIds = ids;
      ids = new WeakMap<object, string>();
      if (!Array.isArray(next)) return;

      // JSON Forms replaces an edited object. Keep the grid node when the
      // previous row disappeared and the new row occupies its position.
      const sameLength = Array.isArray(previous) && next.length === previous.length;
      const existingRows = new Set(next.map(objectRow));
      next.forEach((value, index) => {
        const row = objectRow(value);
        if (!row) return;
        const oldRow = sameLength ? objectRow(previous[index]) : undefined;
        const movedId = oldRow && !existingRows.has(oldRow) ? previousIds.get(oldRow) : undefined;
        ids.set(row, previousIds.get(row) ?? movedId ?? uniqueId('object-'));
      });
    },
    { flush: 'sync' },
  );

  const gridRows = computed<object[]>((previous) => {
    const values = rows();
    if (!Array.isArray(values)) return [];
    return values.map((value, index) => {
      if (isObject(value)) return value;
      const oldRow = previous?.[index];
      if (isPrimitiveRow(oldRow) && Object.is(oldRow[primitive].value, value)) return oldRow;
      // Primitives can repeat. The ID belongs to the source slot.
      return { [primitive]: { id: `primitive-${index}`, value } } satisfies PrimitiveGridRow;
    });
  });

  const getRowId: GetRowIdFunc = ({ data }) =>
    isPrimitiveRow(data) ? data[primitive].id : getObjectId(toRaw(data));
  return { gridRows, getRowId };
}
