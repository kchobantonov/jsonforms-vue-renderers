import { createDefaultValue, deriveTypes, Resolve, type JsonSchema } from '@jsonforms/core';
import cloneDeep from 'lodash/cloneDeep';
import { schemaConjunction } from './schemaConjunction';

export function objectPropertyDefaults(schema: JsonSchema, root: JsonSchema) {
  const defaults = new Map<string, unknown>();
  for (const fragment of schemaConjunction(schema, root).fragments) {
    for (const [name, property] of Object.entries(fragment.properties ?? {})) {
      const resolved = property.$ref ? Resolve.schema(root, property.$ref, root) : property;
      if (resolved?.default !== undefined) defaults.set(name, cloneDeep(resolved.default));
    }
  }
  return Object.fromEntries(defaults);
}

export function createInitialValue(schema: JsonSchema, root: JsonSchema) {
  const resolved = schema.$ref ? Resolve.schema(root, schema.$ref, root) : schema;
  if (!resolved) return {};
  const types = deriveTypes(resolved);
  if (types.length === 1 && types[0] === 'object' && resolved.default === undefined) {
    return objectPropertyDefaults(resolved, root);
  }
  return createDefaultValue(schema, root);
}
