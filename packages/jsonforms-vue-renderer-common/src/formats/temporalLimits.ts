import type { JsonSchema } from '@jsonforms/core';
import { toRaw } from 'vue';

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

export function resolveTemporalLimit(value: unknown, data: unknown, path: string): unknown {
  if (typeof value === 'string') return value;
  if (!value || typeof value !== 'object' || !('$data' in value) || typeof value.$data !== 'string')
    return;
  const pointer = value.$data;
  if (/~(?![01])/.test(pointer)) return;
  if (pointer.startsWith('/')) return readPath(data, pointerSegments(pointer));

  const relative = /^(0|[1-9]\d*)(\/.*)?$/.exec(pointer);
  const segments = path ? path.split('.') : [];
  if (!relative || Number(relative[1]) > segments.length) return;
  const parent = segments.slice(0, segments.length - Number(relative[1]));
  return readPath(data, relative[2] ? parent.concat(pointerSegments(relative[2])) : parent);
}
