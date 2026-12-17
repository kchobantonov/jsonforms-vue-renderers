<template>
  <DispatchRenderer
    :schema="schema"
    :uischema="layout"
    :path="path"
    :readonly="readonly"
    :renderers="form.renderers"
    :cells="form.cells"
  />
  <p v-if="discardBlocked" role="status">
    {{
      t(
        'composite.discardRestricted',
        'The form settings no longer allow this change. Edit the draft or cancel.',
      )
    }}
  </p>
</template>

<script setup lang="ts">
import { ExtendedDispatchRenderer as DispatchRenderer } from './ExtendedDispatchRenderer';
import {
  UPDATE_DATA,
  coreReducer,
  resolveData,
  update,
  type CoreActions,
  type JsonSchema,
  type JsonFormsCore,
  type UISchemaElement,
} from '@jsonforms/core';
import { useJsonForms, useTranslator } from '@jsonforms/vue';
import cloneDeep from 'lodash/cloneDeep';
import isEqual from 'lodash/isEqual';
import {
  computed,
  inject,
  onScopeDispose,
  provide,
  reactive,
  ref,
  shallowRef,
  toRefs,
  watch,
} from 'vue';
import { FormContextKey } from '../core/types';
import {
  provideDraftAdditionalErrors,
  usePendingEdits,
} from '@chobantonov/jsonforms-vue-renderer-common';

const props = defineProps<{
  schema: JsonSchema;
  layout: UISchemaElement;
  path: string;
  readonly: boolean;
}>();
const parent = useJsonForms();
const t = useTranslator();
const context = inject(FormContextKey, undefined);
const original = parent.core;
if (!original) throw new Error('Tuple detail requires a JSON Forms state');
const { additionalErrors, registerCore } = provideDraftAdditionalErrors(parent);
const core = shallowRef<JsonFormsCore>(
  registerCore({
    ...original,
    data: cloneDeep(original.data),
    additionalErrors: additionalErrors.value,
  }),
);
watch(additionalErrors, (errors) => {
  core.value = registerCore({ ...core.value, additionalErrors: errors });
});
const draftReadonly = computed(() => props.readonly || parent.readonly === true);

// A registry match at this position has already been applied by the dialog.
// Keep normal registry lookup available to every descendant.
const uischemas = computed(() =>
  (parent.uischemas ?? []).map((entry) => ({
    ...entry,
    tester: (schema: JsonSchema, scope: string, path: string) =>
      path === props.path ? -1 : entry.tester(schema, scope, path),
  })),
);
const form = reactive({ ...toRefs(parent), core, uischemas, readonly: draftReadonly });
provide('jsonforms', form);
provide('dispatch', dispatch);

if (context) {
  provide(
    FormContextKey,
    ref({
      ...toRefs(context.value),
      data: computed(() => core.value.data),
      errors: computed(() => core.value.errors ?? []),
      additionalErrors,
      readonly: draftReadonly,
    }),
  );
}

const pending = usePendingEdits(form);
watch(
  draftReadonly,
  (locked) => {
    if (locked) pending.cancel();
  },
  { flush: 'sync' },
);
const value = computed(() => resolveData(core.value.data, props.path));
const originalValue = cloneDeep(value.value);
const discard = shallowRef<{ value: unknown; allowed: () => boolean }>();
const discardBlocked = computed(() => {
  const staged = discard.value;
  // Recheck an explicit discard while its result is still the intended change.
  return (
    !!staged &&
    !staged.allowed() &&
    isEqual(staged.value, value.value) &&
    !isEqual(originalValue, value.value)
  );
});
let active = true;
let changed = false;

function dispatch(action: CoreActions) {
  if (!active || draftReadonly.value || action.type !== UPDATE_DATA) return;
  const path = action.path;
  if (path !== props.path && !path?.startsWith(props.path + '.')) return;
  core.value = registerCore(coreReducer(core.value, action));
  changed = true;
}

function replace(next: unknown, allowed: () => boolean) {
  pending.cancel();
  dispatch(update(props.path, () => next));
  discard.value = { value: cloneDeep(value.value), allowed };
}

function cancel() {
  if (!active) return;
  active = false;
  pending.cancel();
}

async function resolve() {
  return (await pending.resolve()) && active && !discardBlocked.value;
}

async function settle() {
  if (!(await resolve())) return { kind: 'blocked' } as const;
  const next = value.value;
  if (!changed || isEqual(originalValue, next)) return { kind: 'unchanged' } as const;
  return { kind: 'changed', value: next } as const;
}

onScopeDispose(cancel);
defineExpose({
  resolve,
  settle,
  cancel,
  cancelPending: pending.cancel,
  replace,
  value: () => value.value,
});
</script>
