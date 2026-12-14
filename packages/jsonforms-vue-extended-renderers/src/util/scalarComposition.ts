import { Resolve, type JsonSchema } from '@jsonforms/core';
import { commonMultipleOf, numericBounds } from '@chobantonov/jsonforms-vue-renderer-common';

const combinators = ['allOf', 'anyOf', 'oneOf'] as const;
const scalarTypes = new Set(['string', 'number', 'integer', 'boolean', 'null']);
const assertions = new Set([
  'type',
  'minimum',
  'maximum',
  'exclusiveMinimum',
  'exclusiveMaximum',
  'multipleOf',
  'minLength',
  'maxLength',
  'pattern',
  'title',
  'description',
  'default',
  'examples',
  'deprecated',
  '$comment',
]);

function resolvePart(part: JsonSchema, root: JsonSchema): JsonSchema | undefined {
  if (typeof part === 'boolean') return undefined;
  if (!part?.$ref) return part;
  if (!part.$ref.startsWith('#/') || Object.keys(part).length !== 1) return undefined;
  try {
    return Resolve.schema(root, part.$ref, root);
  } catch {
    return undefined;
  }
}

function compatible(
  schema: JsonSchema,
  root: JsonSchema,
  type: string,
  ancestors: ReadonlySet<JsonSchema>,
): boolean {
  const part = resolvePart(schema, root);
  if (!part || ancestors.has(part)) return false;
  const next = new Set(ancestors).add(part);
  return Object.entries(part).every(([key, value]) => {
    if (key === 'type') return value === type;
    if (combinators.some((keyword) => keyword === key)) {
      return (
        Array.isArray(value) &&
        value.length > 0 &&
        value.every((child) => compatible(child, root, type, next))
      );
    }
    return assertions.has(key);
  });
}

function inferType(schema: JsonSchema, root: JsonSchema) {
  // Each alternative must establish its type. An intersection needs just one
  // typed conjunct, and the remaining conjuncts may be annotations.
  const types = (schema.allOf ?? [])
    .map((part) => resolvePart(part, root)?.type)
    .filter((type) => type !== undefined);
  for (const alternatives of [schema.anyOf, schema.oneOf]) {
    const alternativesTypes = alternatives?.map((part) => resolvePart(part, root)?.type) ?? [];
    if (alternativesTypes.every((type) => type !== undefined)) types.push(...alternativesTypes);
  }
  return types.length > 0 && types.every((type) => type === types[0]) ? types[0] : undefined;
}

export function scalarCompositionType(schema: JsonSchema, root: JsonSchema) {
  if (
    schema.enum ||
    Object.prototype.hasOwnProperty.call(schema, 'const') ||
    schema.anyOf?.length === 1 ||
    schema.oneOf?.length === 1
  )
    return undefined;
  const parts = combinators.flatMap<JsonSchema>((keyword) => schema[keyword] ?? []);
  if (!parts.length) return undefined;
  const type = schema.type ?? inferType(schema, root);
  if (typeof type !== 'string' || !scalarTypes.has(type)) return undefined;
  return parts.every((part) => compatible(part, root, type, new Set([schema]))) ? type : undefined;
}

export function scalarConjuncts(schema: JsonSchema, root: JsonSchema): JsonSchema[] {
  const seen = new Set<JsonSchema>([schema]);
  function collect(part: JsonSchema): JsonSchema[] {
    const resolved = resolvePart(part, root);
    if (!resolved || seen.has(resolved)) return [];
    seen.add(resolved);
    return [resolved, ...(resolved.allOf ?? []).flatMap(collect)];
  }
  return (schema.allOf ?? []).flatMap(collect);
}

export function scalarCompositionSchema(schema: JsonSchema, root: JsonSchema) {
  const type = scalarCompositionType(schema, root);
  if (!type) return undefined;
  const projected = { ...schema, type } as JsonSchema;
  for (const keyword of combinators) delete projected[keyword];
  const conjuncts = [schema, ...scalarConjuncts(schema, root)];
  if (type === 'number' || type === 'integer') {
    projectNumericBounds(projected, conjuncts);
    const multiple = commonMultipleOf(conjuncts.map((part) => part.multipleOf));
    if (multiple !== undefined) projected.multipleOf = multiple;
  }
  for (const [key, strictest] of [
    ['minLength', Math.max],
    ['maxLength', Math.min],
  ] as const) {
    const bounds = conjuncts
      .map((part) => part[key])
      .filter((value): value is number => typeof value === 'number');
    if (bounds.length) projected[key] = strictest(...bounds);
  }
  return projected;
}

type NumericBound = NonNullable<ReturnType<typeof numericBounds>['minimum']>;

function strongestBound(bounds: Array<NumericBound | undefined>, extreme: typeof Math.min) {
  const limits = bounds.filter((bound) => bound !== undefined);
  if (!limits.length) return undefined;
  const value = extreme(...limits.map((bound) => bound.value));
  return { value, exclusive: limits.some((bound) => bound.value === value && bound.exclusive) };
}

function projectNumericBounds(projected: JsonSchema, conjuncts: JsonSchema[]) {
  const bounds = conjuncts.map(numericBounds);
  const lower = strongestBound(
    bounds.map((bound) => bound.minimum),
    Math.max,
  );
  const upper = strongestBound(
    bounds.map((bound) => bound.maximum),
    Math.min,
  );
  if (lower) {
    projected.minimum = lower.value;
    if (lower.exclusive) projected.exclusiveMinimum = lower.value;
    else delete projected.exclusiveMinimum;
  }
  if (upper) {
    projected.maximum = upper.value;
    if (upper.exclusive) projected.exclusiveMaximum = upper.value;
    else delete projected.exclusiveMaximum;
  }
}
