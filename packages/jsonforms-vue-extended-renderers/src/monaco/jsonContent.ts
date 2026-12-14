import type { JsonSchema } from '@jsonforms/core';
import { isSchemaObject, isolateValueSchema } from '@chobantonov/jsonforms-vue-renderer-common';
import type Ajv from 'ajv';
import { toRaw } from 'vue';
import { schemaResourceView } from '../util/schemaResources';

type ContentAnnotations = {
  contentMediaType?: unknown;
  contentEncoding?: unknown;
  contentSchema?: unknown;
};

export function isMonacoJsonContent(schema: (JsonSchema & ContentAnnotations) | undefined) {
  return (
    schema?.type === 'string' &&
    schema.contentMediaType === 'application/json' &&
    schema.contentEncoding === undefined
  );
}

export function monacoJsonContentSchema(
  schema: JsonSchema & ContentAnnotations,
  root: JsonSchema,
  ajv: Ajv | undefined,
): JsonSchema | undefined {
  if (!isMonacoJsonContent(schema) || !ajv) return;
  const content = toRaw(schema.contentSchema);
  if (typeof content === 'boolean') return content ? {} : { not: {} };
  if (isSchemaObject(content)) return isolateContentSchema(content, root, ajv);
}

function isolateContentSchema(content: Record<string, unknown>, root: JsonSchema, ajv: Ajv) {
  const view = schemaResourceView(toRaw(root), ajv);
  // Only the host's already registered schema resources may inform the editor.
  if (view.unresolved.length) return;
  const section = view.projected.get(content) ?? content;
  const isolated = isolateValueSchema(section as JsonSchema, view.schema);
  const document = { ...isolated };
  if (root.$schema && !document.$schema) document.$schema = root.$schema;
  return document;
}
