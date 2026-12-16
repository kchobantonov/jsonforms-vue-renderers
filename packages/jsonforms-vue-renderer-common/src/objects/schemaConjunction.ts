import { isScoped, type JsonSchema, type JsonSchema7, type UISchemaElement } from '@jsonforms/core';
import type { Ajv } from 'ajv';
import { ownsProperty } from './additionalPropertySchema';
import { isSchemaObject, mapSchemaChildren } from './schemaChildren';

export function localSchemaAt(ref: string, root: JsonSchema) {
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

export function authoredReferenceSchema(schema: JsonSchema, ui: UISchemaElement) {
  const scoped = localSchemaAt(isScoped(ui) ? ui.scope : '#', schema);
  if (isSchemaObject(scoped) && typeof scoped.$ref === 'string') return scoped;
}

export function hasSchemaKeyword(
  value: unknown,
  test: (schema: Record<string, unknown>) => boolean,
) {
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

export function schemaConjunction(schema: JsonSchema, root: JsonSchema, ajv?: Ajv) {
  const fragments: JsonSchema[] = [];
  const seen = new WeakSet<object>();
  const schemaId = ajv?.opts.schemaId ?? '$id';
  const hasEmbeddedResources =
    hasSchemaKeyword(
      root,
      (candidate) => candidate !== root && ownsProperty(candidate, schemaId),
    ) ||
    (schema !== root && ownsProperty(schema, schemaId));
  function visit(candidate: unknown) {
    if (!isSchemaObject(candidate) || seen.has(candidate)) return;
    seen.add(candidate);
    const { $ref, allOf } = candidate;
    if (typeof $ref === 'string' && !hasEmbeddedResources) visit(localSchemaAt($ref, root));
    if ($ref && ajv?.opts.ignoreKeywordsWithRef) return;
    fragments.push(candidate);
    if (Array.isArray(allOf)) allOf.forEach(visit);
  }
  visit(schema);
  return { fragments, hasEmbeddedResources };
}

export function schemaIsReadonly(schema: JsonSchema, root: JsonSchema, ajv?: Ajv): boolean {
  if (!schema.$ref && !schema.allOf) return (schema as JsonSchema7).readOnly === true;
  return schemaConjunction(schema, root, ajv).fragments.some(
    (fragment) => (fragment as JsonSchema7).readOnly === true,
  );
}
