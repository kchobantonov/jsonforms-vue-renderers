import { and, optionIs, rankWith, schemaMatches, uiTypeIs } from '@jsonforms/core';

export const signatureControlTester = rankWith(
  8,
  and(
    uiTypeIs('Control'),
    optionIs('format', 'signature'),
    schemaMatches(
      (schema) =>
        schema.type === 'string' &&
        (schema as { contentEncoding?: unknown }).contentEncoding === undefined &&
        schema.format !== 'byte' &&
        schema.format !== 'binary',
    ),
  ),
);
