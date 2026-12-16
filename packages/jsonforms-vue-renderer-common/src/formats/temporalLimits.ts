import type { JsonSchema } from '@jsonforms/core';
import { toRaw } from 'vue';
import { localSchemaAt } from '../objects/schemaConjunction';
import { isSchemaObject, mapSchemaChildren, type SchemaObject } from '../objects/schemaChildren';

export const temporalLimitKeywords = [
  'formatMinimum',
  'formatExclusiveMinimum',
  'formatMaximum',
  'formatExclusiveMaximum',
] as const;
export type TemporalLimitKeyword = (typeof temporalLimitKeywords)[number];

const conjunctsBySchema = new WeakMap<JsonSchema, readonly JsonSchema[]>();

/** Attach the original conjuncts to a scalar presentation without adding schema keywords. */
export function setTemporalConjuncts(schema: JsonSchema, conjuncts: readonly JsonSchema[]) {
  conjunctsBySchema.set(toRaw(schema), conjuncts);
}

export function temporalLimits(schema: JsonSchema, data: unknown, path: string) {
  const conjuncts = conjunctsBySchema.get(toRaw(schema)) ?? [];
  return [schema, ...conjuncts].flatMap((source) =>
    temporalLimitKeywords.flatMap((keyword) => {
      const value = resolveTemporalLimit(
        (source as Partial<Record<TemporalLimitKeyword, unknown>>)[keyword],
        data,
        path,
      );
      return typeof value === 'string' ? [[keyword, value] as const] : [];
    }),
  );
}

function readPath(data: unknown, segments: string[]) {
  for (const part of segments) {
    if (
      data === null ||
      typeof data !== 'object' ||
      !Object.prototype.hasOwnProperty.call(data, part)
    )
      return undefined;
    data = (data as Record<string, unknown>)[part];
  }
  return data;
}

function pointerSegments(pointer: string) {
  return pointer
    .slice(1)
    .split('/')
    .map((part) => part.replace(/~1/g, '/').replace(/~0/g, '~'));
}

function instanceKey(data: unknown, segments: string[]) {
  const key = segments[segments.length - 1];
  if (key === undefined) return;
  const parent = readPath(data, segments.slice(0, -1));
  return Array.isArray(parent) ? Number(key) : key;
}

const relativePointerPattern = /^(0|[1-9]\d*)(#|\/.*)?$/;

type TemporalDataPath = string | readonly string[];

function relativePointer(pointer: string, data: unknown, path: TemporalDataPath) {
  const match = relativePointerPattern.exec(pointer);
  if (!match) return;
  const [, up, tail] = match;
  const segments = typeof path === 'string' ? (path ? path.split('.') : []) : path;
  const depth = segments.length - Number(up);
  if (depth < 0) return;
  const base = segments.slice(0, depth);
  if (tail === '#') return instanceKey(data, base);
  return readPath(data, tail ? base.concat(pointerSegments(tail)) : base);
}

function resolvePointer(pointer: string, data: unknown, path: TemporalDataPath) {
  if (/~(?![01])/.test(pointer)) return;
  if (pointer === '') return data;
  if (pointer.startsWith('/')) return readPath(data, pointerSegments(pointer));
  return relativePointer(pointer, data, path);
}

export function resolveTemporalLimit(
  value: unknown,
  data: unknown,
  path: TemporalDataPath,
): unknown {
  if (typeof value === 'string') return value;
  const pointer = dataPointer(value);
  if (pointer !== undefined) return resolvePointer(pointer, data, path);
}

function dataPointer(value: unknown) {
  if (value && typeof value === 'object' && '$data' in value && typeof value.$data === 'string')
    return value.$data;
}

const childInstances = new Set([
  'properties',
  'patternProperties',
  'additionalProperties',
  'unevaluatedProperties',
  'items',
  'prefixItems',
  'additionalItems',
  'unevaluatedItems',
  'contains',
]);
const declarationKeywords = new Set(['definitions', '$defs', 'contentSchema']);

function externalPointer(pointer: string, localDepth: number) {
  if (pointer === '' || pointer.startsWith('/')) return pointer;
  const match = relativePointerPattern.exec(pointer);
  if (!match) return;
  const [, up, tail = ''] = match;
  const outside = Number(up) - localDepth;
  if (outside > 0 || (outside === 0 && tail === '#')) return outside + tail;
}

function temporalReferenceDepth(schema: SchemaObject) {
  let limit = -1;
  function inspect(source: SchemaObject): SchemaObject {
    for (const keyword of temporalLimitKeywords) {
      const pointer = dataPointer(source[keyword]);
      if (pointer === undefined) continue;
      const match = relativePointerPattern.exec(pointer);
      const depth = match ? Number(match[1]) + 1 : 0;
      if (Number.isSafeInteger(depth)) limit = Math.max(limit, depth);
    }
    mapSchemaChildren(source, inspect);
    return source;
  }

  inspect(schema);
  return limit;
}

function temporalReferenceName(definitions: unknown) {
  const names = isSchemaObject(definitions) ? definitions : {};
  let name = 'jsonformsTemporalBounds';
  while (Object.prototype.hasOwnProperty.call(names, name)) name += '_';
  return name;
}

function externalTemporalValues(source: SchemaObject, depth: number) {
  return temporalLimitKeywords.flatMap((keyword) => {
    const pointer = dataPointer(source[keyword]);
    const outside = pointer === undefined ? undefined : externalPointer(pointer, depth);
    return outside === undefined ? [] : [[keyword, outside] as const];
  });
}

/** Resolve bounds outside the isolated schema's instance against the original document. */
export function materializeIsolatedTemporalBounds(
  schema: JsonSchema,
  documentData: () => unknown,
  documentPath: readonly string[],
): JsonSchema {
  if (!isSchemaObject(schema)) return schema;
  const maxDepth = temporalReferenceDepth(schema);
  if (maxDepth < 0) return schema;
  const group = temporalReferenceName(schema.definitions);
  const references = new Map<string, string | undefined>();
  const definitions = new Map<string, SchemaObject>();

  function referenceTarget(ref: unknown) {
    if (typeof ref !== 'string') return;
    const target = localSchemaAt(ref, schema);
    if (isSchemaObject(target) && target.$id === undefined) return target;
  }

  function specialize(ref: unknown, depth: number) {
    const target = referenceTarget(ref);
    if (!target) return;
    const level = Math.min(depth, maxDepth);
    const key = JSON.stringify([ref, level]);
    if (references.has(key)) return references.get(key);

    const id = String(references.size);
    const pointer = '#/definitions/' + group + '/definitions/' + id;
    // Register before visiting. Beyond maxDepth, only absolute pointers can
    // require rebasing, so recursive references reuse the same definition.
    references.set(key, pointer);
    const next = visit(target, level);
    if (next === target) {
      references.set(key, undefined);
      return;
    }
    definitions.set(id, next);
    return pointer;
  }

  function visit(source: SchemaObject, depth: number): SchemaObject {
    let changed = false;
    const next = mapSchemaChildren(source, (child, [keyword]) => {
      if (declarationKeywords.has(keyword)) return child;
      const rebased = visit(child, childInstances.has(keyword) ? depth + 1 : depth);
      changed ||= rebased !== child;
      return rebased;
    });
    const ref = specialize(source.$ref, depth);
    if (ref) {
      next.$ref = ref;
      changed = true;
    }
    for (const [keyword, outside] of externalTemporalValues(source, depth)) {
      changed = true;
      const value = resolvePointer(outside, documentData(), documentPath);
      if (typeof value === 'string') next[keyword] = value;
      else delete next[keyword];
    }
    return changed ? next : source;
  }

  const resolved = visit(schema, 0) as JsonSchema;
  if (!definitions.size) return resolved;
  return {
    ...resolved,
    definitions: {
      ...resolved.definitions,
      [group]: { definitions: Object.fromEntries(definitions) },
    },
  } as JsonSchema;
}
