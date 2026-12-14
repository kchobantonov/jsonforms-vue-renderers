import { UPDATE_DATA, type CoreActions } from '@jsonforms/core';
import { useDispatch, useJsonForms } from '@jsonforms/vue';
import { watch } from 'vue';
import {
  mixedTreeArrayTargets,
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
      const targets = path ? mixedTreeArrayTargets(form.core?.data, path.split('.')) : [];
      return { path, targets };
    },
    (current, previous) => {
      if (current.path !== previous.path) {
        cancel();
        return;
      }
      // A cell write updates its slot in place. A write to an ancestor can
      // still replace a nested table's rows.
      const write = cellWrites.get(form);
      if (write !== undefined && !current.path?.startsWith(`${write}.`)) return;
      if (
        current.targets.length !== previous.targets.length ||
        current.targets.some((target, index) => !Object.is(target, previous.targets[index]))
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
