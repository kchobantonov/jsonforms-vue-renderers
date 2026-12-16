import {
  defaultErrorTranslator,
  getControlPath,
  type JsonSchema,
  type Translator,
  type UISchemaElement,
} from '@jsonforms/core';
import type { ErrorObject } from 'ajv';
import { toRaw } from 'vue';
import { scalarConjuncts } from './scalarComposition';

function isAlternative(error: ErrorObject) {
  return error.keyword === 'anyOf' || error.keyword === 'oneOf';
}

function alternativeSummary(error: ErrorObject, message: string | undefined) {
  const oneOf = error.keyword === 'oneOf';
  const matches = error.params.passingSchemas;
  const multiple = oneOf && Array.isArray(matches) && matches.length > 1;
  const stockMessage = oneOf
    ? 'must match exactly one schema in oneOf'
    : 'must match a schema in anyOf';
  const fallback = multiple
    ? 'Value matches more than one permitted alternative.'
    : 'Value does not match any permitted alternative.';
  return {
    key: multiple ? 'composition.multipleMatches' : 'composition.noMatch',
    message: message === stockMessage ? fallback : (message ?? fallback),
  };
}

export function translateScalarError(
  error: ErrorObject,
  translate: Translator,
  uischema: UISchemaElement | undefined,
  context: { path: string; schema: JsonSchema },
) {
  if (!isAlternative(error)) return defaultErrorTranslator(error, translate, uischema);

  let hasOverride = false;
  const message = defaultErrorTranslator(
    error,
    (...args) => {
      const translated = translate(...args);
      if (translated !== undefined) hasOverride = true;
      return translated;
    },
    uischema,
  );
  if (hasOverride) return message;

  const summary = alternativeSummary(error, message);
  return translate(summary.key, summary.message, { ...context, error, uischema });
}

function referencePrefixes(error: ErrorObject) {
  const schema = error.parentSchema as JsonSchema | undefined;
  const branches = error.keyword === 'oneOf' ? schema?.oneOf : schema?.anyOf;
  return (branches ?? [])
    .map((branch) => branch.$ref)
    .filter((ref): ref is string => typeof ref === 'string' && ref.startsWith('#/'));
}

export function scalarDisplayErrors(
  errors: ErrorObject[],
  path: string,
  schema: JsonSchema,
  root: JsonSchema,
) {
  const local = errors.filter((error) => getControlPath(error) === path);
  const summaries = local.filter(isAlternative);
  const alternativePrefixes = summaries.flatMap((error) => [
    error.schemaPath,
    ...referencePrefixes(error),
  ]);
  const enclosing = new Set([schema, ...scalarConjuncts(schema, root)].map(toRaw));
  return errors.filter((error) => {
    if (getControlPath(error) !== path) return true;
    if (summaries.includes(error)) {
      return !summaries.some((parent) => error.schemaPath.startsWith(parent.schemaPath + '/'));
    }
    if (error.parentSchema && enclosing.has(toRaw(error.parentSchema))) return true;
    return !alternativePrefixes.some((prefix) => error.schemaPath.startsWith(prefix + '/'));
  });
}
