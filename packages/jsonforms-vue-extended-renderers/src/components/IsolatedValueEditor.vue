<template>
  <JsonForms
    :data="value"
    :schema="isolatedSchema"
    :uischema="uischema"
    :readonly="readonly"
    :renderers="renderers ?? form.renderers ?? []"
    :cells="form.cells"
    :uischemas="form.uischemas"
    :config="form.config"
    :i18n="form.i18n"
    :ajv="form.core?.ajv"
    :validation-mode="form.core?.validationMode"
    :middleware="middleware"
  />
</template>

<script setup lang="ts">
import {
  UPDATE_DATA,
  type JsonSchema,
  type JsonFormsRendererRegistryEntry,
  type Middleware,
  type UISchemaElement,
} from '@jsonforms/core';
import { JsonForms, useJsonForms } from '@jsonforms/vue';
import isEqual from 'lodash/isEqual';
import { computed, inject, provide } from 'vue';
import {
  isolateValueSchema,
  materializeIsolatedTemporalBounds,
  MixedTreeValueScope,
  providePendingEditScope,
  retainMixedTreeValueOnUpdate,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { IsolatedDocumentKey, type IsolatedDocument } from '../util/isolatedDocument';

const props = defineProps<{
  value: unknown;
  schema: JsonSchema;
  segments: readonly string[];
  rootSchema: JsonSchema;
  uischema: UISchemaElement;
  update: (previous: unknown, value: unknown) => boolean;
  readonly?: boolean;
  retainValue?: boolean;
  renderers?: JsonFormsRendererRegistryEntry[];
  sharePending?: boolean;
}>();
const form = useJsonForms();
if (props.sharePending) providePendingEditScope({ shareWith: form });
const outerDocument = inject(IsolatedDocumentKey, undefined);
const document: IsolatedDocument = {
  data: outerDocument?.data ?? (() => form.core?.data),
  segments: () => [...(outerDocument?.segments() ?? []), ...props.segments],
};
provide(IsolatedDocumentKey, document);
const localSchema = computed(() => isolateValueSchema(props.schema, props.rootSchema));
const isolatedSchema = computed<JsonSchema>((previous) => {
  const next = materializeIsolatedTemporalBounds(
    localSchema.value,
    document.data,
    document.segments(),
  );
  return previous && isEqual(previous, next) ? previous : next;
});
provide(MixedTreeValueScope, () =>
  props.retainValue ? { path: '', schema: isolatedSchema.value } : undefined,
);
const middleware: Middleware = (state, action, reducer) => {
  const guarded =
    props.retainValue && action.type === UPDATE_DATA && action.path === ''
      ? retainMixedTreeValueOnUpdate(action, props.schema.type)
      : action;
  const next = reducer(state, guarded);
  if (action.type !== UPDATE_DATA || Object.is(state.data, next.data)) return next;
  return props.update(state.data, next.data) ? next : state;
};
</script>
