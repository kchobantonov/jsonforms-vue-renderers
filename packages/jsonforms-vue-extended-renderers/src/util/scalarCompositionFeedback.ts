import {
  defaultErrorTranslator,
  getControlPath,
  type ErrorTranslator,
  type JsonSchema,
} from '@jsonforms/core';
import { useJsonForms } from '@jsonforms/vue';
import type { ErrorObject } from 'ajv';
import { computed, provide, reactive, toRaw, toRefs, type ComputedRef } from 'vue';
import { shareErrorOwnership, sharePendingEdits } from '@chobantonov/jsonforms-vue-renderer-common';
import { scalarDisplayErrors } from './scalarCompositionErrors';

export function provideScalarCompositionFeedback(
  source: ComputedRef<{ path: string; schema: JsonSchema; rootSchema: JsonSchema }>,
  projected: ComputedRef<JsonSchema | undefined>,
) {
  const parent = useJsonForms();
  // The delegated editor sees a copy of presentation feedback. The document
  // reducer, error events, validator, and data remain owned by the parent.
  const originals = new WeakMap<ErrorObject, ErrorObject>();
  function project(error: ErrorObject): ErrorObject {
    if (getControlPath(error) !== source.value.path) return error;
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
      const { path, schema, rootSchema } = source.value;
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
}
