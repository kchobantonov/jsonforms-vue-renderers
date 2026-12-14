import type { JsonSchema } from '@jsonforms/core';
import { isSchemaObject, mapSchemaChildren } from './schemaChildren';

// Keep local pointers relative to the original form schema when the selected
// property's schema becomes the root of a separate JSON Forms instance.
export function isolateValueSchema(schema: JsonSchema, rootSchema: JsonSchema): JsonSchema {
  if (!isSchemaObject(schema) || schema === rootSchema) return schema;
  const definitions = schema.definitions ?? {};
  let name = 'jsonformsTreeRoot';
  while (Object.prototype.hasOwnProperty.call(definitions, name)) name += '_';
  const anchor = `#/definitions/${name}`;
  let usesContext = false;

  function visit(source: Record<string, unknown>): Record<string, unknown> {
    const next = mapSchemaChildren(source, visit);
    if (isLocalPointer(source.$ref)) {
      usesContext = true;
      next.$ref = anchor + source.$ref.slice(1);
    }
    return next;
  }

  const local = visit(schema) as JsonSchema;
  if (!usesContext) return local;
  const context = isSchemaObject(rootSchema) ? (visit(rootSchema) as JsonSchema) : rootSchema;
  // Use the existing Ajv instance without registering the form's ID twice.
  delete (context as { $id?: string }).$id;
  delete (local as { $id?: string }).$id;
  return { ...local, definitions: { ...local.definitions, [name]: context } } as JsonSchema;
}

function isLocalPointer(ref: unknown): ref is string {
  return typeof ref === 'string' && (ref === '#' || ref.startsWith('#/'));
}
