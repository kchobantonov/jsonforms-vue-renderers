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
import { scalarDisplayErrors, translateScalarError } from './scalarCompositionErrors';

export function provideScalarCompositionFeedback(
  source: ComputedRef<{ path: string; schema: JsonSchema; rootSchema: JsonSchema }>,
  projected: ComputedRef<JsonSchema | undefined>,
) {
  const parent = useJsonForms();
  // The delegated editor sees a copy of presentation feedback. The document
  // reducer, error events, validator, and data remain owned by the parent.
  const originals = new WeakMap<ErrorObject, { error: ErrorObject; document: boolean }>();
  function project(error: ErrorObject, document: boolean): ErrorObject {
    if (getControlPath(error) !== source.value.path) return error;
    const keyword =
      error.keyword === 'anyOf' || error.keyword === 'oneOf' ? 'errorMessage' : error.keyword;
    const copy = { ...error, keyword, parentSchema: projected.value };
    originals.set(copy, { error, document });
    return copy;
  }

  const translateError: ErrorTranslator = (error, t, ui) => {
    const original = originals.get(toRaw(error));
    const sourceError = original?.error ?? error;
    const custom = parent.i18n?.translateError;
    if (custom && custom !== defaultErrorTranslator) return custom(sourceError, t, ui);
    return original?.document
      ? translateScalarError(sourceError, t, ui, source.value)
      : defaultErrorTranslator(sourceError, t, ui);
  };
  const presentationState = reactive({
    ...toRefs(parent),
    i18n: computed(() => ({ ...parent.i18n, translateError })),
    core: computed(() => {
      const core = parent.core;
      if (!core || !projected.value) return core;
      const { path, schema, rootSchema } = source.value;
      return {
        ...core,
        errors: scalarDisplayErrors(core.errors ?? [], path, schema, rootSchema).map((error) =>
          project(error, true),
        ),
        additionalErrors: core.additionalErrors?.map((error) => project(error, false)),
      };
    }),
  });
  sharePendingEdits(parent, presentationState);
  shareErrorOwnership(parent, presentationState);
  provide('jsonforms', presentationState);
}
