<template>
  <DispatchRenderer v-if="control.visible && delegate" v-bind="delegate" />
</template>

<script setup lang="ts">
import { ExtendedDispatchRenderer as DispatchRenderer } from '../components/ExtendedDispatchRenderer';
import {
  composePaths,
  createLabelDescriptionFrom,
  defaultErrorTranslator,
  getControlPath,
  hasReadonlyRule,
  toDataPathSegments,
  type ControlElement,
  type ErrorTranslator,
  type JsonSchema,
} from '@jsonforms/core';
import { rendererProps, useJsonForms, useJsonFormsControl } from '@jsonforms/vue';
import type { ErrorObject } from 'ajv';
import { computed, provide, reactive, toRaw, toRefs } from 'vue';
import { shareErrorOwnership, sharePendingEdits } from '@chobantonov/jsonforms-vue-renderer-common';
import { scalarCompositionSchema } from '../util/scalarComposition';
import { scalarDisplayErrors } from '../util/scalarCompositionErrors';

const props = defineProps(rendererProps<ControlElement>());
const { control } = useJsonFormsControl(props);
const parent = useJsonForms();
const projected = computed(() =>
  scalarCompositionSchema(control.value.schema, control.value.rootSchema),
);
const delegate = computed(() => {
  const { label, path, required, enabled, readonly, renderers, cells, uischema } = control.value;
  const presentation = projected.value;
  if (!presentation) return undefined;
  const shown = createLabelDescriptionFrom(uischema, presentation).show;
  const pieces = toDataPathSegments(uischema.scope);
  const property = pieces.pop();
  const scoped = property !== undefined;
  const scope = scoped ? `#/properties/${property.replace(/~/g, '~0').replace(/\//g, '~1')}` : '#';
  const schema = scoped
    ? ({
        type: 'object',
        properties: { [property]: presentation },
        required: required ? [property] : undefined,
      } as JsonSchema)
    : presentation;
  return {
    schema,
    uischema: {
      ...uischema,
      label: shown ? label || uischema.label : false,
      options: hasReadonlyRule(uischema) ? { ...uischema.options, readonly } : uischema.options,
      scope,
      rule: undefined,
    },
    path: scoped ? pieces.reduce(composePaths, props.path) : path,
    enabled,
    readonly,
    renderers,
    cells,
  };
});

// The delegated editor sees a copy of presentation feedback. The document
// reducer, error events, validator, and data remain owned by the parent.
const originals = new WeakMap<ErrorObject, ErrorObject>();
function project(error: ErrorObject): ErrorObject {
  if (getControlPath(error) !== control.value.path) return error;
  const keyword =
    error.keyword === 'anyOf' || error.keyword === 'oneOf' ? 'errorMessage' : error.keyword;
  const copy = { ...error, keyword, parentSchema: projected.value };
  originals.set(copy, error);
  return copy;
}

const translateError: ErrorTranslator = (error, t, ui) =>
  (parent.i18n?.translateError ?? defaultErrorTranslator)(
    originals.get(toRaw(error)) ?? error,
    t,
    ui,
  );
const presentationState = reactive({
  ...toRefs(parent),
  i18n: computed(() => ({ ...parent.i18n, translateError })),
  core: computed(() => {
    const core = parent.core;
    if (!core) return undefined;
    const { path, schema, rootSchema } = control.value;
    return {
      ...core,
      errors: scalarDisplayErrors(core.errors ?? [], path, schema, rootSchema).map(project),
      additionalErrors: core.additionalErrors?.map(project),
    };
  }),
});
sharePendingEdits(parent, presentationState);
shareErrorOwnership(parent, presentationState);
provide('jsonforms', presentationState);
</script>
