import { resolveData, UPDATE_DATA, type CoreActions } from '@jsonforms/core';
import { useDispatch, useJsonForms } from '@jsonforms/vue';
import { computed, provide, watch, type Ref } from 'vue';
import { providePendingEditScope, usePendingEdits } from '../interaction/pendingEdits';

interface ItemTarget {
  path: string;
  rows: unknown[];
  index: number;
}

const emptyRows: unknown[] = [];

function relocatedIndex(before: unknown[], after: unknown[], index: number) {
  const item = before[index];
  if (item === null || typeof item !== 'object') return;
  if (before.indexOf(item) !== index || before.lastIndexOf(item) !== index) return;
  const nextIndex = after.indexOf(item);
  if (nextIndex >= 0 && after.lastIndexOf(item) === nextIndex) return nextIndex;
}

export function useArrayItemIdentity(path: Readonly<Ref<string>>, active: Ref<number[]>) {
  const form = useJsonForms();
  const dispatch = useDispatch();
  const pending = usePendingEdits(form);
  const cancelDrafts = providePendingEditScope();
  const rows = computed<unknown[]>(() => {
    const value = resolveData(form.core?.data, path.value);
    return Array.isArray(value) ? value : emptyRows;
  });
  const scopedChanges = new WeakMap<unknown[], unknown[]>();
  let writingItem = false;
  let nextSelection: number[] | undefined;

  // Descendant writes replace their item in place. Collection actions supply the
  // index mapping for structural changes. Host replacements establish identity
  // only by retaining a unique object reference.
  provide('dispatch', (action: CoreActions) => {
    const prefix = path.value ? `${path.value}.` : '';
    const target = action.type === UPDATE_DATA ? action.path : undefined;
    const withinCollection =
      target?.startsWith(prefix) && /^\d+(?:\.|$)/.test(target.slice(prefix.length));
    const previous = writingItem;
    writingItem = !!withinCollection;
    try {
      dispatch(action);
    } finally {
      writingItem = previous;
    }
  });

  watch(
    rows,
    (after, before) => {
      if (nextSelection) {
        active.value = nextSelection.filter((index) => index < after.length);
        return;
      }
      if (writingItem && before.length === after.length) {
        scopedChanges.set(before, after);
        return;
      }
      const index = active.value[0];
      if (index === undefined) return;
      const next = relocatedIndex(before, after, index);
      if (next === index) return;
      cancelDrafts();
      active.value = next === undefined ? [] : [next];
    },
    { flush: 'sync' },
  );

  watch(
    path,
    () => {
      cancelDrafts();
      active.value = [];
    },
    { flush: 'sync' },
  );

  function target(index: number): ItemTarget {
    return { path: path.value, rows: rows.value, index };
  }

  function locate(item: ItemTarget): number | undefined {
    if (
      item.path !== path.value ||
      !Number.isInteger(item.index) ||
      item.index < 0 ||
      item.index >= item.rows.length
    )
      return;
    const current = rows.value;
    for (
      let source: unknown[] | undefined = item.rows;
      source;
      source = scopedChanges.get(source)
    ) {
      if (source === current) return item.index;
    }
    return relocatedIndex(item.rows, current, item.index);
  }

  function change(action: () => void, selection: number[]) {
    nextSelection = selection;
    try {
      action();
    } finally {
      nextSelection = undefined;
    }
  }

  return { target, locate, change, settle: pending.resolve };
}
