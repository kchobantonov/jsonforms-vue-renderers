import {
  isControl,
  rankWith,
  optionIs,
  Resolve,
  type JsonSchema,
  type Tester,
} from '@jsonforms/core';
import { positionalArrayDefinition } from '@chobantonov/jsonforms-vue-renderer-common';

function isFileString(schema: JsonSchema) {
  return (
    schema.type === 'string' &&
    ((schema as { contentEncoding?: string }).contentEncoding === 'base64' ||
      schema.format === 'byte' ||
      schema.format === 'binary')
  );
}

export function resolveFileItemSchema(
  schema: JsonSchema,
  rootSchema: JsonSchema,
): JsonSchema | undefined {
  if (
    schema.type !== 'array' ||
    !schema.items ||
    typeof schema.items !== 'object' ||
    Array.isArray(schema.items) ||
    positionalArrayDefinition(schema)
  )
    return;
  const item = schema.items.$ref
    ? Resolve.schema(rootSchema, schema.items.$ref, rootSchema)
    : schema.items;
  return item?.type === 'string' ? item : undefined;
}

export const isFileArrayControl: Tester = (ui, schema, context) => {
  if (!isControl(ui) || !ui.scope) return false;
  const root = context?.rootSchema ?? schema;
  // Cell dispatch supplies the value schema while retaining the column's scope.
  const candidate = Resolve.schema(schema, ui.scope, root) ?? schema;
  const item = candidate && resolveFileItemSchema(candidate, root);
  return !!item && (isFileString(item) || optionIs('format', 'file')(ui, schema, context));
};

import { isBase64FileControl } from './types';

const scalarFileTester = rankWith(4, isBase64FileControl);
const arrayFileTester = rankWith(7, isFileArrayControl);
export const fileControlTester: typeof scalarFileTester = (ui, schema, context) =>
  Math.max(scalarFileTester(ui, schema, context), arrayFileTester(ui, schema, context));
