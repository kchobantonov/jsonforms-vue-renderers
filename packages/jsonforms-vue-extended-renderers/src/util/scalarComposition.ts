import { Resolve, type JsonSchema } from '@jsonforms/core';
import { toRaw } from 'vue';
import {
  commonMultipleOf,
  numericBounds,
  setTemporalConjuncts,
  temporalLimitKeywords,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { conjunctiveAnnotations, presentationAnnotationKeys } from './conjunctiveAnnotations';

const combinators = ['allOf', 'anyOf', 'oneOf'] as const;
const scalarTypes = new Set(['string', 'number', 'integer', 'boolean', 'null']);
// Keep integers distinct from fractional numbers while intersecting type domains.
const jsonTypes = [...scalarTypes, 'object', 'array'];
const temporalFormats = new Set(['date', 'time', 'date-time']);
const temporalLimits = new Set<string>(temporalLimitKeywords);
const fallbackSchemas = new WeakSet<JsonSchema>();
const referenceMetadata = new Set(['$ref', '$schema', '$defs', 'definitions', '$anchor']);
const displayAnnotations = new Set<string>(
  presentationAnnotationKeys.filter((keyword) => keyword !== 'default'),
);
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
  ...presentationAnnotationKeys,
]);

type ScalarResolution = { root: JsonSchema; ignoreRefSiblings?: boolean };

function resolvePart(part: JsonSchema, resolution: ScalarResolution): JsonSchema | undefined {
  if (typeof part === 'boolean') return undefined;
  if (!part?.$ref) return part;
  const { $ref, ...siblings } = part;
  if (!$ref.startsWith('#/')) return undefined;
  const { root, ignoreRefSiblings } = resolution;
  try {
    const target = Resolve.schema(root, $ref, root);
    if (!target || ignoreRefSiblings || !Object.keys(siblings).length) return target;
    return { allOf: [target, siblings] } as JsonSchema;
  } catch {
    return undefined;
  }
}

function compatible(
  schema: JsonSchema,
  resolution: ScalarResolution,
  shape: { type: string; format?: string },
  ancestors: ReadonlySet<JsonSchema>,
): boolean {
  const part = resolvePart(schema, resolution);
  if (!part || ancestors.has(schema) || ancestors.has(part)) return false;
  const next = new Set(ancestors).add(schema).add(part);
  return Object.entries(part).every(([key, value]) => {
    if (key === 'type') return [value].flat().every((type) => scalarTypes.has(type));
    if (key === 'format') return value === shape.format;
    if (temporalLimits.has(key)) return !!shape.format && part.format === shape.format;
    if (combinators.some((keyword) => keyword === key)) {
      return (
        Array.isArray(value) &&
        value.length > 0 &&
        value.every((child) => compatible(child, resolution, shape, next))
      );
    }
    return assertions.has(key);
  });
}

function declaredTypes(type: JsonSchema['type']) {
  if (type === undefined) return jsonTypes;
  return [type].flat().flatMap((value) => (value === 'number' ? ['integer', 'number'] : [value]));
}

function permittedTypes(
  schema: JsonSchema,
  resolution: ScalarResolution,
  ancestors: ReadonlySet<JsonSchema>,
): readonly string[] {
  const part = resolvePart(schema, resolution);
  if (!part || ancestors.has(schema) || ancestors.has(part)) return jsonTypes;
  const next = new Set(ancestors).add(schema).add(part);
  const domain = (child: JsonSchema) => permittedTypes(child, resolution, next);
  const declared = declaredTypes(part.type);
  const intersection = (part.allOf ?? []).map(domain);
  const alternatives = [part.anyOf, part.oneOf].filter((branches) => branches !== undefined);
  // The union is an upper bound for oneOf. Exclusive matches stay with validation.
  const unions = alternatives.map((branches) => branches.flatMap(domain));
  const restrictions = [...intersection, ...unions];
  return declared.filter((type) => restrictions.every((types) => types.includes(type)));
}

function inferType(schema: JsonSchema, resolution: ScalarResolution) {
  const possible = permittedTypes(schema, resolution, new Set());
  const editors = new Set(
    possible.map((type) => (type === 'integer' && possible.includes('number') ? 'number' : type)),
  );
  if (editors.size === 1) return [...editors][0];
}

function hasSpecializedControl(schema: JsonSchema) {
  return (
    !!schema.enum ||
    Object.prototype.hasOwnProperty.call(schema, 'const') ||
    schema.anyOf?.length === 1 ||
    schema.oneOf?.length === 1
  );
}

function scalarShape(schema: JsonSchema, resolution: ScalarResolution, conjuncts: JsonSchema[]) {
  if (hasSpecializedControl(schema)) return undefined;
  const parts = combinators.flatMap<JsonSchema>((keyword) => schema[keyword] ?? []);
  if (!parts.length) return undefined;
  const type = inferType(schema, resolution);
  if (typeof type !== 'string' || !scalarTypes.has(type)) return undefined;
  const format = temporalFormat(schema, type, conjuncts);
  const shape = { type, format };
  return parts.every((part) => compatible(part, resolution, shape, new Set([schema])))
    ? shape
    : undefined;
}

function temporalFormat(schema: JsonSchema, type: string, conjuncts: JsonSchema[]) {
  if (type !== 'string') return;
  const format = schema.format ?? conjuncts.find((part) => part.format)?.format;
  if (format && temporalFormats.has(format)) return format;
}

export function scalarCompositionType(schema: JsonSchema, root: JsonSchema) {
  if (fallbackSchemas.has(toRaw(schema))) return undefined;
  return scalarShape(schema, { root }, scalarConjuncts(schema, root))?.type;
}

export function scalarCompositionFallback(schema: JsonSchema): JsonSchema {
  const fallback = { ...schema };
  fallbackSchemas.add(fallback);
  return fallback;
}

export function scalarReferenceComposition(
  resolved: JsonSchema,
  authored: JsonSchema | undefined,
  ignoreRefSiblings = false,
): JsonSchema {
  if (!authored || ignoreRefSiblings || !resolved || resolved.$ref) return resolved;
  const siblings = Object.fromEntries(
    Object.entries(authored).filter(([key]) => !referenceMetadata.has(key)),
  ) as JsonSchema;
  const keys = Object.keys(siblings);
  if (!keys.length) return resolved;
  if (keys.every((key) => displayAnnotations.has(key)) && !combinators.some((key) => resolved[key]))
    return resolved;
  return { ...resolved, allOf: [...(resolved.allOf ?? []), siblings] } as JsonSchema;
}

export function scalarConjuncts(
  schema: JsonSchema,
  root: JsonSchema,
  ignoreRefSiblings = false,
): JsonSchema[] {
  const seen = new Set<JsonSchema>([schema]);
  function collect(part: JsonSchema): JsonSchema[] {
    const resolved = resolvePart(part, { root, ignoreRefSiblings });
    if (!resolved || seen.has(part) || seen.has(resolved)) return [];
    seen.add(part);
    seen.add(resolved);
    return [resolved, ...(resolved.allOf ?? []).flatMap(collect)];
  }
  return (schema.allOf ?? []).flatMap(collect);
}

export function scalarCompositionSchema(
  schema: JsonSchema,
  root: JsonSchema,
  ignoreRefSiblings = false,
) {
  const branches = scalarConjuncts(schema, root, ignoreRefSiblings);
  const shape = scalarShape(schema, { root, ignoreRefSiblings }, branches);
  if (!shape) return undefined;
  const { type, format } = shape;
  const conjuncts = [schema, ...branches];
  const projected = { ...schema, ...conjunctiveAnnotations(conjuncts), type } as JsonSchema;
  for (const keyword of combinators) delete projected[keyword];
  if (format) {
    projected.format = format;
    setTemporalConjuncts(
      projected,
      branches.filter((branch) => branch.format === format),
    );
  }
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
