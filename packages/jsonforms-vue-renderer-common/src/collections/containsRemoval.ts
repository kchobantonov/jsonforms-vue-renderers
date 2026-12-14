import type { JsonSchema, JsonSchema7 } from '@jsonforms/core';
import type { Ajv, ValidateFunction } from 'ajv';
import cloneDeep from 'lodash/cloneDeep';
import isEqual from 'lodash/isEqual';
import { branchValidator } from '../composition/branchValidation';
import { hasSchemaKeyword, schemaConjunction } from '../objects/schemaConjunction';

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

type ContainsSchema = JsonSchema7 & { minContains?: number };

export function containsMinimum(ajv: Ajv | undefined, schema: JsonSchema) {
  const { contains, minContains } = schema as ContainsSchema;
  if (contains === undefined) return 0;
  return ajv?.getKeyword('minContains') ? (minContains ?? 1) : 1;
}

function containsMinimumSchema(ajv: Ajv, schema: JsonSchema) {
  const minimum = containsMinimum(ajv, schema);
  if (minimum === 0) return;
  const { contains } = schema as ContainsSchema;
  return ajv.getKeyword('minContains')
    ? ({ type: 'array', contains, minContains: minimum } satisfies ContainsSchema)
    : ({ type: 'array', contains } satisfies ContainsSchema);
}

function collectMinimumSchemas(ajv: Ajv, schema: JsonSchema, root: JsonSchema) {
  const { fragments, hasEmbeddedResources } = schemaConjunction(schema, root, ajv);
  return fragments
    .map((fragment) => containsMinimumSchema(ajv, fragment))
    .filter((constraint) => constraint !== undefined)
    .filter(
      (constraint) => !hasEmbeddedResources || !hasSchemaKeyword(constraint, (s) => '$ref' in s),
    );
}

function isSynchronous(
  validate: ValidateFunction | null | undefined,
): validate is ValidateFunction {
  return !!validate && !('$async' in validate && validate.$async);
}

export function containsTransitionGuard(
  ajv: Ajv | undefined,
  schema: JsonSchema | undefined,
  rootSchema: JsonSchema | undefined,
) {
  if (!ajv || !schema) return;
  if ((schema as JsonSchema7).contains === undefined && !schema.$ref && !schema.allOf?.length)
    return;
  const context = rootSchema ?? schema;
  const constraints = collectMinimumSchemas(ajv, schema, context);
  if (!constraints.length || requiresDocument(context)) return;
  const validators = constraints
    .filter((constraint) => !requiresDocument(constraint))
    .map((constraint) => branchValidator(ajv, constraint, context))
    .filter(isSynchronous);
  if (!validators.length) return;

  return (before: readonly unknown[], after: readonly unknown[]) =>
    validators.every(
      (validate) => probe(validate, before) !== true || probe(validate, after) !== false,
    );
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
