import type { JsonSchema } from '@jsonforms/core';
import type { Ajv } from 'ajv';
import { schemaConjunction } from '../objects/schemaConjunction';

export function arrayItemConstraints(
  schema: JsonSchema | undefined,
  root?: JsonSchema,
  ajv?: Ajv,
  resolved?: JsonSchema,
) {
  const fragments = schema ? schemaConjunction(schema, root ?? schema, ajv).fragments : [];
  return {
    uniqueItems:
      resolved?.uniqueItems === true || fragments.some((part) => part.uniqueItems === true),
    minItems: Math.max(resolved?.minItems ?? 0, ...fragments.map((part) => part.minItems ?? 0)),
    maxItems: Math.min(
      resolved?.maxItems ?? Infinity,
      ...fragments.map((part) => part.maxItems ?? Infinity),
    ),
  };
}
