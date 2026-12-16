import { Resolve, type JsonSchema, type JsonSchema7 } from '@jsonforms/core';
import { toRaw } from 'vue';
import { conjunctiveAnnotations } from './conjunctiveAnnotations';

type Field = JsonSchema7 | boolean;
const projections = new WeakMap<JsonSchema, WeakMap<JsonSchema, JsonSchema>>();
const legacyProjections = new WeakMap<JsonSchema, WeakMap<JsonSchema, JsonSchema>>();

export function allOfReferenceView(
  resolved: JsonSchema,
  authored: JsonSchema | undefined,
  root: JsonSchema,
): JsonSchema {
  if (!authored || resolved === authored) return resolved;
  if (!authored.properties && !authored.required && !authored.allOf) return resolved;

  const { properties, required } = allOfFields(
    {
      allOf: [resolved, authored].map(({ properties, required }) => ({ properties, required })),
    } as JsonSchema,
    root,
  );
  return {
    ...resolved,
    ...conjunctiveAnnotations([authored, resolved]),
    properties,
    required,
    ...(authored.allOf && { allOf: [...(resolved.allOf ?? []), ...authored.allOf] }),
  } as JsonSchema;
}

function conjuncts(
  schema: JsonSchema,
  root: JsonSchema,
  ancestors: ReadonlySet<JsonSchema>,
  ignoreRefSiblings: boolean,
) {
  const parts = new Set<JsonSchema>();
  const seen = new Set(ancestors);
  function visit(part: JsonSchema | boolean | undefined) {
    if (!part || typeof part !== 'object' || seen.has(part)) return;
    seen.add(part);
    if (ignoreRefSiblings && part.$ref) {
      if (part.$ref.startsWith('#')) visit(Resolve.schema(root, part.$ref, root));
      return;
    }
    parts.add(part);
    if (part.$ref?.startsWith('#')) visit(Resolve.schema(root, part.$ref, root));
    part.allOf?.forEach(visit);
  }
  visit(schema);
  return parts;
}

function fieldSchema(
  parts: Set<Field>,
  root: JsonSchema,
  ancestors: ReadonlySet<JsonSchema>,
  ignoreRefSiblings: boolean,
): Field {
  const fields = [...parts];
  if (fields.length === 1) return fields[0];
  if (parts.has(false)) return false;
  const allOf = fields.filter((field): field is JsonSchema7 => typeof field === 'object');
  return projectFields({ allOf } as JsonSchema7, root, ancestors, ignoreRefSiblings) as JsonSchema7;
}

/**
 * Give a combined layout direct access to fields from every static conjunct.
 * The parent form still validates the original schema, with its original references.
 */
export function allOfFields(
  input: JsonSchema,
  rootSchema: JsonSchema,
  ignoreRefSiblings = false,
): JsonSchema {
  const schema = toRaw(input);
  const root = toRaw(rootSchema);
  const cache = ignoreRefSiblings ? legacyProjections : projections;
  let views = cache.get(root);
  if (!views) cache.set(root, (views = new WeakMap()));
  const previous = views.get(schema);
  if (previous) return previous;
  const view = projectFields(schema, root, new Set(), ignoreRefSiblings);
  views.set(schema, view);
  views.set(view, view);
  return view;
}

function projectFields(
  schema: JsonSchema,
  root: JsonSchema,
  ancestors: ReadonlySet<JsonSchema>,
  ignoreRefSiblings: boolean,
): JsonSchema {
  const parts = conjuncts(schema, root, ancestors, ignoreRefSiblings);
  if (parts.size < 2) return schema;

  const byName = new Map<string, Set<Field>>();
  const required = new Set<string>();
  for (const part of parts) {
    for (const [name, field] of Object.entries(part.properties ?? {})) {
      if (!byName.has(name)) byName.set(name, new Set());
      byName.get(name)!.add(field as Field);
    }
    part.required?.forEach((name) => required.add(name));
  }
  const annotations = conjunctiveAnnotations([...parts]);
  if (byName.size === 0 && required.size === 0) return { ...schema, ...annotations } as JsonSchema;

  const visited = new Set([...ancestors, ...parts]);
  const properties = Object.fromEntries(
    Array.from(byName, ([name, fields]) => [
      name,
      fieldSchema(fields, root, visited, ignoreRefSiblings),
    ]),
  );
  return { ...schema, ...annotations, properties, required: [...required] } as JsonSchema;
}
