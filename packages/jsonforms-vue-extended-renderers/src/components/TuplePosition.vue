<template>
  <div class="jsonforms-tuple-position">
    <RecursiveChildLink
      v-if="childLink"
      :schema="editorSchema"
      :uischema="childLinkUi"
      :path="path"
    />
    <TupleComplexPosition
      v-else-if="complex"
      :value="data[index]"
      :schema="editorSchema"
      :authored-schema="typeof schema === 'object' ? schema : undefined"
      :root-schema="rootSchema"
      :uischema="uischema"
      :path="path"
      :fallback-label="label"
      :enabled="enabled"
      :readonly="positionReadonly"
      :position-options="positionOptions"
      :commit-error="draft?.message"
      :commit="commitDetail"
      @dismiss="cancel"
    />
    <DispatchRenderer
      v-else
      :schema="editorSchema"
      :uischema="uischema"
      :path="path"
      :enabled="enabled"
      :readonly="positionReadonly"
      :renderers="form.renderers"
      :cells="form.cells"
    />
    <p v-if="draft && !complex" role="alert" class="jsonforms-tuple-error">{{ draft.message }}</p>
  </div>
</template>

<script setup lang="ts">
import { ExtendedDispatchRenderer as DispatchRenderer } from './ExtendedDispatchRenderer';
import {
  UPDATE_DATA,
  composePaths,
  isInherentlyReadonly,
  resolveData,
  setDataAt,
  unsetDataAt,
  type ControlElement,
  type JsonSchema,
} from '@jsonforms/core';
import { useDispatch, useJsonForms, useTranslator } from '@jsonforms/vue';
import cloneDeep from 'lodash/cloneDeep';
import { computed, inject, provide, shallowRef, watch } from 'vue';
import {
  fillTuplePrefix,
  recursiveTreeNavigation,
  resolveTupleValue,
  schemaIsReadonly,
  tupleEditorSchema,
  tupleEmptyValue,
  tuplePositionLabel,
  type TupleValueSchema,
  usePendingEdits,
} from '@chobantonov/jsonforms-vue-renderer-common';

import type { TuplePositionBinding } from '../util/tupleLayout';
import { documentSegments, IsolatedDocumentKey } from '../util/isolatedDocument';
import TupleComplexPosition from './TupleComplexPosition.vue';
import RecursiveChildLink from './RecursiveChildLink.vue';

const props = defineProps<
  TuplePositionBinding & {
    schema: TupleValueSchema;
    index: number;
    authored?: ControlElement;
  }
>();
const form = useJsonForms();
const dispatch = useDispatch();
const t = useTranslator();
const path = computed(() => composePaths(props.parentPath, String(props.index)));
const navigation = inject(recursiveTreeNavigation, undefined);
const document = inject(IsolatedDocumentKey, undefined);
const childLink = computed(() => !!navigation?.label(documentSegments(document, path.value)));
const childLinkUi = { type: 'RecursiveChildLink' };
const actualSchema = computed(() => resolveTupleValue(props.schema, props.rootSchema));
const label = computed(() => tuplePositionLabel(props.index, t.value));
const editorSchema = computed(() => tupleEditorSchema(actualSchema.value, label.value));
const uischema = computed<ControlElement>(() => ({
  ...props.authored,
  type: 'Control',
  scope: '#',
  rule: undefined,
  label: props.authored?.label ?? (props.index >= props.prefix.length ? label.value : undefined),
}));
const positionReadonly = computed(() => {
  const { schema, rootSchema } = props;
  const locked = typeof schema === 'object' && schemaIsReadonly(schema, rootSchema, form.core?.ajv);
  return isInherentlyReadonly(
    { jsonforms: form },
    { path: path.value, readonly: props.readonly },
    uischema.value,
    locked ? { readOnly: true } : editorSchema.value,
    form.core?.data,
    form.config,
  );
});
const complex = computed(
  () => editorSchema.value.type === 'object' || editorSchema.value.type === 'array',
);
const draft = shallowRef<{ message: string; value: unknown; resumable: boolean }>();
const editable = computed(() => props.enabled && !positionReadonly.value);

function commit(value: unknown, resumable = true): boolean {
  const filled = fillTuplePrefix(currentValues(), props.index, props.prefix, props.rootSchema);
  if (filled.next) {
    filled.next[props.index] = value;
    draft.value = undefined;
    props.write(filled.next);
    return true;
  }
  draft.value = {
    message: t
      .value('tuple.missingPosition', `Enter Item ${filled.missing} first.`, {
        position: filled.missing,
      })
      .replace('{position}', String(filled.missing)),
    value,
    resumable,
  };
  return false;
}

function commitDetail(value: unknown) {
  return editable.value && commitPosition(value, false);
}

function currentValues(): unknown[] {
  const data = resolveData(form.core?.data, props.parentPath);
  return Array.isArray(data) ? data : [];
}

function handlePositionUpdate(relative: string, updater: (value: unknown) => unknown) {
  if (!editable.value) return;
  const previous = currentValues()[props.index];
  if (!relative) {
    commitPosition(updater(cloneDeep(previous)));
    return;
  }
  const next = updater(cloneDeep(resolveData(previous, relative)));
  const base = previous ?? emptyChildContainer(editorSchema.value);
  commit(
    next === undefined
      ? unsetDataAt(base, relative)
      : setDataAt(base, relative, next, editorSchema.value),
  );
}

function emptyChildContainer(schema: JsonSchema) {
  return Array.isArray(schema.items) || schema.type === 'array' ? [] : {};
}

function commitPosition(next: unknown, resumable = true) {
  const value = next === undefined ? tupleEmptyValue(actualSchema.value) : next;
  if (value !== undefined) return commit(value, resumable);
  draft.value = {
    message: t.value('tuple.valueRequired', 'Enter a value for this position.'),
    value: undefined,
    resumable: false,
  };
  return false;
}

provide('dispatch', (action: Parameters<typeof dispatch>[0]) => {
  const prefix = path.value + '.';
  if (
    action.type !== UPDATE_DATA ||
    (action.path !== path.value && !action.path?.startsWith(prefix))
  ) {
    dispatch(action);
    return;
  }
  handlePositionUpdate(
    action.path === path.value ? '' : action.path.slice(prefix.length),
    action.updater,
  );
});

function cancel() {
  draft.value = undefined;
}
function retry() {
  if (editable.value && draft.value?.resumable) commit(draft.value.value);
}

watch([path, editable, () => props.data[props.index]], cancel);
usePendingEdits().register({
  isBlocked: () => editable.value && !!draft.value,
  flush: retry,
  cancel,
});
</script>
