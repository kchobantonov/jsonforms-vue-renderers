<template>
  <JsonForms
    :data="value"
    :schema="isolatedSchema"
    :uischema="uischema"
    :readonly="readonly"
    :renderers="form.renderers ?? []"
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
  type Middleware,
  type UISchemaElement,
} from '@jsonforms/core';
import { JsonForms, useJsonForms } from '@jsonforms/vue';
import { computed, provide } from 'vue';
import {
  isolateValueSchema,
  MixedTreeValueScope,
  retainMixedTreeValueOnUpdate,
} from '@chobantonov/jsonforms-vue-renderer-common';

const props = defineProps<{
  value: unknown;
  schema: JsonSchema;
  rootSchema: JsonSchema;
  uischema: UISchemaElement;
  update: (previous: unknown, value: unknown) => boolean;
  readonly?: boolean;
  retainValue?: boolean;
}>();
const form = useJsonForms();
const isolatedSchema = computed(() => isolateValueSchema(props.schema, props.rootSchema));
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
