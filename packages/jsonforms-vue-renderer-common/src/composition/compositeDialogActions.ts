import { encode, Resolve, resolveData, type JsonSchema } from '@jsonforms/core';
import type { Ajv } from 'ajv';
import { containsMinimum } from '../collections/containsRemoval';
import { schemaConjunction } from '../objects/schemaConjunction';

export function canEmptyCompositeValue(
  value: unknown,
  schema: JsonSchema,
  root: JsonSchema,
  ajv: Ajv | undefined,
  restricted: boolean,
  authoredSchema?: JsonSchema,
) {
  if (!value || typeof value !== 'object' || Object.keys(value).length === 0) return false;
  if (!restricted) return true;
  const { fragments } = schemaConjunction(authoredSchema ?? schema, root, ajv);
  if (authoredSchema && !fragments.includes(schema)) fragments.push(schema);
  return Array.isArray(value)
    ? fragments.every((part) => !(part.minItems || containsMinimum(ajv, part)))
    : fragments.every((part) => !(part.minProperties || part.required?.length));
}

function minimumProperties(
  schema: JsonSchema,
  root: JsonSchema,
  seen = new Set<JsonSchema>(),
): number {
  if (seen.has(schema)) return 0;
  seen.add(schema);
  const target = schema.$ref && Resolve.schema(root, schema.$ref, root);
  return Math.max(
    schema.minProperties ?? 0,
    target ? minimumProperties(target, root, seen) : 0,
    ...(schema.allOf ?? []).map((part) => minimumProperties(part, root, seen)),
  );
}

function propertySchema(schema: JsonSchema, key: string, root: JsonSchema) {
  return Object.prototype.hasOwnProperty.call(schema.properties ?? {}, key)
    ? schema.properties?.[key]
    : Resolve.schema(schema, `#/properties/${encode(key)}`, root);
}

function itemSchema(schema: JsonSchema, index: number, root: JsonSchema) {
  const resolved = schema.$ref ? (Resolve.schema(root, schema.$ref, root) ?? schema) : schema;
  const positional = (resolved as JsonSchema & { prefixItems?: JsonSchema[] }).prefixItems;
  return (
    positional?.[index] ?? (Array.isArray(resolved.items) ? resolved.items[index] : resolved.items)
  );
}

function schemaAtPath(root: JsonSchema, data: unknown, path: string[]) {
  let schema: JsonSchema | undefined = root;
  for (const key of path) {
    if (!schema) return;
    schema = Array.isArray(data)
      ? itemSchema(schema, Number(key), root)
      : propertySchema(schema, key, root);
    data = resolveData(data, key);
  }
  return schema;
}

export function canUnsetCompositeProperty(
  data: unknown,
  root: JsonSchema,
  path: string,
  restricted: boolean,
) {
  if (!path) return false;
  const parts = path.split('.');
  const key = parts.pop()!;
  const parent = resolveData(data, parts.join('.'));
  if (
    !parent ||
    typeof parent !== 'object' ||
    Array.isArray(parent) ||
    !Object.prototype.hasOwnProperty.call(parent, key)
  )
    return false;
  const schema = schemaAtPath(root, data, parts);
  // Dynamic properties have their own Delete action with separate restrictions.
  if (!schema || !propertySchema(schema, key, root)) return false;
  return !restricted || Object.keys(parent).length > minimumProperties(schema, root);
}
