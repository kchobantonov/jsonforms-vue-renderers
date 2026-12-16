import { UPDATE_DATA, type CoreActions } from '@jsonforms/core';
import { useDispatch, useJsonForms } from '@jsonforms/vue';
import { watch } from 'vue';
import {
  mixedTreeArrayTargetEntries,
  providePendingEditScope,
} from '@chobantonov/jsonforms-vue-renderer-common';

const cellWrites = new WeakMap<object, string>();

export function useArrayCellEditScope(getRowPath: () => string | undefined) {
  const form = useJsonForms();
  const dispatch = useDispatch();
  const cancel = providePendingEditScope({ preserveConflictDialogs: true });

  watch(
    () => {
      const path = getRowPath();
      const segments = path?.split('.') ?? [];
      const targets = mixedTreeArrayTargetEntries(form.core?.data, segments);
      return { path, segments, targets };
    },
    (current, previous) => {
      if (current.path !== previous.path) {
        cancel();
        return;
      }
      // A descendant write can recreate enclosing rows. Other row changes
      // during that dispatch, including middleware replacements, end the draft.
      const write = cellWrites.get(form);
      if (
        current.targets.length !== previous.targets.length ||
        current.targets.some(({ depth, identity }, index) => {
          const before = previous.targets[index];
          if (depth !== before.depth) return true;
          if (Object.is(identity, before.identity)) return false;
          const rowPath = current.segments.slice(0, depth).join('.');
          return !write?.startsWith(`${rowPath}.`);
        })
      ) {
        cancel();
      }
    },
    { flush: 'sync' },
  );

  return (action: CoreActions) => {
    const path = getRowPath();
    if (action.type !== UPDATE_DATA || !path) return dispatch(action);
    if (action.path !== path && !action.path.startsWith(`${path}.`)) return dispatch(action);
    const previous = cellWrites.get(form);
    cellWrites.set(form, action.path);
    try {
      return dispatch(action);
    } finally {
      if (previous === undefined) cellWrites.delete(form);
      else cellWrites.set(form, previous);
    }
  };
}
