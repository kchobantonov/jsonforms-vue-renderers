import type { JsonSchema, JsonSchema7 } from '@jsonforms/core';
import type { Ajv, ValidateFunction } from 'ajv';
import cloneDeep from 'lodash/cloneDeep';
import isEqual from 'lodash/isEqual';
import { branchValidator } from '../composition/branchValidation';

function probe(validate: ValidateFunction, values: readonly unknown[]): boolean | undefined {
  const copy = cloneDeep(values);
  try {
    const result = validate(copy);
    // A validator may coerce values or fill defaults. Its result does not
    // describe the original array when it changes the copy.
    if (typeof result === 'boolean' && isEqual(copy, values)) return result;
  } catch {
    // A host's custom validator may need the full document or other context.
  }
}

function requiresDocument(value: unknown, seen = new WeakSet<object>()): boolean {
  if (!value || typeof value !== 'object' || seen.has(value)) return false;
  seen.add(value);
  return (
    '$data' in value ||
    '$dynamicRef' in value ||
    '$recursiveRef' in value ||
    Object.values(value).some((child) => requiresDocument(child, seen))
  );
}

function containsMinimumSchema(ajv: Ajv, schema: JsonSchema) {
  const { contains, minContains } = schema as JsonSchema7 & { minContains?: number };
  if (contains === undefined) return;
  const minimum = ajv.getKeyword('minContains') ? minContains : undefined;
  if (minimum === 0) return;

  const constraint: JsonSchema7 & { minContains?: number } = { type: 'array', contains };
  if (minimum !== undefined) constraint.minContains = minimum;
  return constraint;
}

export function containsTransitionGuard(
  ajv: Ajv | undefined,
  schema: JsonSchema | undefined,
  rootSchema: JsonSchema | undefined,
) {
  if (!ajv || !schema) return;
  const constraint = containsMinimumSchema(ajv, schema);
  const context = rootSchema ?? schema;
  if (!constraint || requiresDocument(context)) return;
  const validate = branchValidator(ajv, constraint, context);
  if (!validate || ('$async' in validate && validate.$async)) return;

  return (before: readonly unknown[], after: readonly unknown[]) =>
    probe(validate, before) !== true || probe(validate, after) !== false;
}

export function containsRemovalGuard(
  ajv: Ajv | undefined,
  schema: JsonSchema | undefined,
  rootSchema: JsonSchema | undefined,
) {
  const permitsTransition = containsTransitionGuard(ajv, schema, rootSchema);
  if (!permitsTransition) return;
  return (values: readonly unknown[], indices: readonly number[]) => {
    const removed = new Set(indices);
    return permitsTransition(
      values,
      values.filter((_, index) => !removed.has(index)),
    );
  };
}
