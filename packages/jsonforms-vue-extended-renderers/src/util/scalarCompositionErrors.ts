import { getControlPath, type JsonSchema } from '@jsonforms/core';
import type { ErrorObject } from 'ajv';
import { toRaw } from 'vue';
import { scalarConjuncts } from './scalarComposition';

function isAlternative(error: ErrorObject) {
  return error.keyword === 'anyOf' || error.keyword === 'oneOf';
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
