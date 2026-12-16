import {
  findUISchema,
  isControl,
  type JsonFormsUISchemaRegistryEntry,
  type JsonSchema,
  type UISchemaElement,
} from '@jsonforms/core';

export function preserveDetailGeneration(fallback: UISchemaElement, detail: unknown) {
  if (typeof detail === 'string' && detail.toUpperCase() === 'GENERATE' && isControl(fallback)) {
    return { ...fallback, options: { ...fallback.options, detail: 'GENERATE' } };
  }
  return fallback;
}

/** Leave an omitted detail to the caller's ordinary presentation. */
export function resolveEditorDetail(
  detail: string | UISchemaElement | undefined,
  registry: JsonFormsUISchemaRegistryEntry[],
  schema: JsonSchema,
  path: string,
  root: JsonSchema,
  fallback: UISchemaElement,
  scope = '#',
) {
  if (detail === undefined) return fallback;
  return findUISchema(
    registry,
    schema,
    scope,
    path,
    () => preserveDetailGeneration(fallback, detail),
    { type: 'Control', scope, options: { detail } },
    root,
  );
}
