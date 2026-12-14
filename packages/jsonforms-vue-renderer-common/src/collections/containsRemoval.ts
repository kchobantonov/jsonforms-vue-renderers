import type { JsonSchema, JsonSchema7 } from '@jsonforms/core';
import type { Ajv, ValidateFunction } from 'ajv';
import cloneDeep from 'lodash/cloneDeep';
import isEqual from 'lodash/isEqual';
import { branchValidator } from '../composition/branchValidation';
import { ownsProperty } from '../objects/additionalPropertySchema';
import { isSchemaObject, mapSchemaChildren } from '../objects/schemaChildren';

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

function localSchemaAt(ref: string, root: JsonSchema) {
  if (ref === '#') return root;
  if (!ref.startsWith('#/')) return;
  try {
    const path = decodeURIComponent(ref.slice(2)).split('/');
    return path.reduce<unknown>((value, segment) => {
      const key = segment.replace(/~1/g, '/').replace(/~0/g, '~');
      if (value && typeof value === 'object' && ownsProperty(value, key))
        return (value as Record<string, unknown>)[key];
    }, root);
  } catch {
    // A malformed URI fragment cannot be projected as a local pointer.
  }
}

function hasSchemaKeyword(value: unknown, test: (schema: Record<string, unknown>) => boolean) {
  const seen = new WeakSet<object>();
  let found = false;
  function visit(schema: Record<string, unknown>) {
    if (found || seen.has(schema)) return schema;
    seen.add(schema);
    found = test(schema);
    if (!found) mapSchemaChildren(schema, visit);
    return schema;
  }
  if (isSchemaObject(value)) visit(value);
  return found;
}

function collectMinimumSchemas(ajv: Ajv, schema: JsonSchema, root: JsonSchema) {
  const fragments: JsonSchema[] = [];
  const seen = new WeakSet<object>();
  const hasEmbeddedResources =
    hasSchemaKeyword(
      root,
      (candidate) => candidate !== root && ownsProperty(candidate, ajv.opts.schemaId),
    ) ||
    (schema !== root && ownsProperty(schema, ajv.opts.schemaId));
  function visit(candidate: unknown) {
    if (!isSchemaObject(candidate) || seen.has(candidate)) return;
    seen.add(candidate);
    const { $ref, allOf } = candidate;
    if (typeof $ref === 'string' && !hasEmbeddedResources) visit(localSchemaAt($ref, root));
    if ($ref && ajv.opts.ignoreKeywordsWithRef) return;
    fragments.push(candidate);
    if (Array.isArray(allOf)) allOf.forEach(visit);
  }
  visit(schema);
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
