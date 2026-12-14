import { Resolve, type JsonSchema, type JsonSchema7 } from '@jsonforms/core';
import { toRaw } from 'vue';

type Field = JsonSchema7 | boolean;
const projections = new WeakMap<JsonSchema, WeakMap<JsonSchema, JsonSchema>>();

function conjuncts(schema: JsonSchema, root: JsonSchema, ancestors: ReadonlySet<JsonSchema>) {
  const parts = new Set<JsonSchema>();
  function visit(part: JsonSchema | boolean | undefined) {
    if (!part || typeof part !== 'object' || parts.has(part) || ancestors.has(part)) return;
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
): Field {
  const fields = [...parts];
  if (fields.length === 1) return fields[0];
  if (parts.has(false)) return false;
  const allOf = fields.filter((field): field is JsonSchema7 => typeof field === 'object');
  const title = allOf.find((field) => field.title !== undefined)?.title;
  const description = allOf.find((field) => field.description !== undefined)?.description;
  const initial = allOf.find((field) => field.default !== undefined);
  const annotations = initial
    ? { title, description, default: initial.default }
    : { title, description };
  return projectFields({ ...annotations, allOf }, root, ancestors) as JsonSchema7;
}

/**
 * Give a combined layout direct access to fields from every static conjunct.
 * The parent form still validates the original schema, with its original references.
 */
export function allOfFields(input: JsonSchema, rootSchema: JsonSchema): JsonSchema {
  const schema = toRaw(input);
  const root = toRaw(rootSchema);
  let views = projections.get(root);
  if (!views) projections.set(root, (views = new WeakMap()));
  const previous = views.get(schema);
  if (previous) return previous;
  const view = projectFields(schema, root, new Set());
  views.set(schema, view);
  views.set(view, view);
  return view;
}

function projectFields(
  schema: JsonSchema,
  root: JsonSchema,
  ancestors: ReadonlySet<JsonSchema>,
): JsonSchema {
  const parts = conjuncts(schema, root, ancestors);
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
  if (byName.size === 0 && required.size === 0) return schema;

  const visited = new Set([...ancestors, ...parts]);
  const properties = Object.fromEntries(
    Array.from(byName, ([name, fields]) => [name, fieldSchema(fields, root, visited)]),
  );
  return { ...schema, properties, required: [...required] } as JsonSchema;
}
