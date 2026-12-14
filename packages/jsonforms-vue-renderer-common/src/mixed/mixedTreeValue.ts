import type { JsonFormsSubStates, JsonSchema, UpdateAction } from '@jsonforms/core';
import { useJsonForms } from '@jsonforms/vue';
import { inject, toRaw, type InjectionKey } from 'vue';

type RetainedValueScope =
  | { path: string; form: JsonFormsSubStates }
  | { path: string; schema: JsonSchema };

export const MixedTreeValueScope: InjectionKey<() => RetainedValueScope | undefined> =
  Symbol('mixed tree value scope');

/** Match the selected binding, including the form boundary of an isolated value. */
export function useRetainedMixedTreeValue(path: () => string) {
  const scope = inject(MixedTreeValueScope, undefined);
  const form = useJsonForms(true);
  return () => {
    const target = scope?.();
    if (!target || !form || target.path !== path()) return false;
    return 'form' in target
      ? target.form === form
      : toRaw(form.core?.schema) === toRaw(target.schema);
  };
}

export function retainedValueOnClear(value: unknown, schemaType?: JsonSchema['type']) {
  const type = typeof schemaType === 'string' ? schemaType : typeof value;
  if (type === 'string') return '';
  if (type === 'boolean') return false;
  return value;
}

export function retainMixedTreeValueOnUpdate(
  action: UpdateAction,
  schemaType?: JsonSchema['type'],
): UpdateAction {
  return {
    ...action,
    updater: (previous: unknown) => {
      const next = action.updater(previous);
      return next === undefined ? retainedValueOnClear(previous, schemaType) : next;
    },
  };
}
