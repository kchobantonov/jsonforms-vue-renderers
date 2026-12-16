import { resolveData, UPDATE_DATA, type CoreActions } from '@jsonforms/core';
import { useDispatch, useJsonForms } from '@jsonforms/vue';
import { computed, nextTick, provide, watch, type Ref } from 'vue';
import { providePendingEditScope, usePendingEdits } from '../interaction/pendingEdits';
import { rowsAfterItemEdits, type ArrayItemEdit } from './arrayItemEdits';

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
  const scopedChanges = new WeakMap<unknown[], ArrayItemEdit>();
  let writingItem: number | undefined;
  let nextSelection: number[] | undefined;

  // Descendant writes replace their item in place. Collection actions supply the
  // index mapping for structural changes. Host replacements establish identity
  // only by retaining a unique object reference.
  provide('dispatch', (action: CoreActions) => {
    const prefix = path.value ? `${path.value}.` : '';
    const target = action.type === UPDATE_DATA ? action.path : undefined;
    const withinCollection =
      target?.startsWith(prefix) && /^(\d+)(?:\.|$)/.exec(target.slice(prefix.length));
    const previous = writingItem;
    writingItem = withinCollection ? Number(withinCollection[1]) : undefined;
    try {
      dispatch(action);
    } finally {
      writingItem = previous;
    }
  });

  function preserveSelectionAfterWrite(before: unknown[], after: unknown[], selected?: number) {
    if (writingItem === undefined || before.length !== after.length) return false;
    scopedChanges.set(before, { rows: after, index: writingItem });
    return (
      selected === undefined ||
      selected === writingItem ||
      Object.is(before[selected], after[selected])
    );
  }

  watch(
    rows,
    (after, before) => {
      if (nextSelection) {
        active.value = nextSelection.filter((index) => index < after.length);
        return;
      }
      const index = active.value[0];
      if (preserveSelectionAfterWrite(before, after, index) || index === undefined) return;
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
    const source = rowsAfterItemEdits(item.rows, current, item.index, scopedChanges);
    return source === current ? item.index : relocatedIndex(source, current, item.index);
  }

  async function mutateRows(indices: readonly number[], action: (indices: number[]) => void) {
    const targets = indices.map(target);
    if (!(await pending.resolve())) return;
    // Host data feedback can arrive in the tick after a local edit settles.
    await nextTick();
    if (pending.pending.value) return;
    const current = targets.map(locate);
    if (current.every((index): index is number => index !== undefined)) action(current);
  }

  function change(action: () => void, selection: number[]) {
    nextSelection = selection;
    try {
      action();
    } finally {
      nextSelection = undefined;
    }
  }

  return { target, locate, change, mutateRows, settle: pending.resolve };
}
