import { useJsonForms } from '@jsonforms/vue';
import {
  computed,
  inject,
  nextTick,
  onScopeDispose,
  provide,
  shallowReactive,
  type InjectionKey,
} from 'vue';

type PendingEdit = {
  flush?: () => void;
  cancel: () => void;
  isPending?: () => boolean;
  isBlocked?: () => boolean;
  handlesTargetReplacement?: boolean;
};

const editsByForm = new WeakMap<object, Set<PendingEdit>>();
const pendingEditScope: InjectionKey<{
  add: (edit: PendingEdit) => void;
  remove: (edit: PendingEdit) => void;
}> = Symbol('pending edit scope');

export function providePendingEditScope({ preserveConflictDialogs = false } = {}) {
  const parentScope = inject(pendingEditScope, undefined);
  const edits = new Set<PendingEdit>();
  provide(pendingEditScope, {
    add(edit) {
      if (!preserveConflictDialogs || !edit.handlesTargetReplacement) edits.add(edit);
      parentScope?.add(edit);
    },
    remove(edit) {
      edits.delete(edit);
      parentScope?.remove(edit);
    },
  });
  return () => cancelEdits(edits);
}

export function sharePendingEdits(parent: object, presentation: object) {
  editsByForm.set(presentation, editsFor(parent)!);
}

export function usePendingEdits(form = useJsonForms(true)) {
  const edits = editsFor(form);
  const scope = inject(pendingEditScope, undefined);
  const blocked = computed(() => [...(edits ?? [])].some((edit) => edit.isBlocked?.()));
  const pending = computed(() => hasUnsettledEdits(edits));
  return {
    blocked,
    pending,
    cancel() {
      cancelEdits(edits);
    },
    register(edit: PendingEdit) {
      edits?.add(edit);
      scope?.add(edit);
      onScopeDispose(() => {
        edit.cancel();
        scope?.remove(edit);
        edits?.delete(edit);
      });
    },
    async resolve() {
      // A write can change which editors are registered.
      const batch = Array.from(edits ?? []);
      for (const edit of batch) edit.flush?.();
      // JSON Forms commits through its reducer synchronously and emits the
      // resulting data and errors through a Vue watcher.
      await nextTick();
      return !pending.value;
    },
  };
}

function cancelEdits(edits: Set<PendingEdit> | undefined) {
  for (const edit of Array.from(edits ?? [])) edit.cancel();
}

function editsFor(form: object | undefined) {
  let edits = form ? editsByForm.get(form) : undefined;
  if (form && !edits) {
    edits = shallowReactive(new Set<PendingEdit>());
    editsByForm.set(form, edits);
  }
  return edits;
}

function hasUnsettledEdits(edits: Set<PendingEdit> | undefined) {
  return [...(edits ?? [])].some((edit) => edit.isBlocked?.() || edit.isPending?.());
}

export function observePendingEdits(form: () => object | undefined) {
  return computed(() => hasUnsettledEdits(editsFor(form())));
}
