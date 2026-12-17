import type { JsonSchema } from '@jsonforms/core';
import { expect, it } from 'vitest';
import { createAjv, schemaDialect } from '../src/core/validate';

const schema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  type: 'array',
  prefixItems: [
    { type: 'string', format: 'email' },
    { type: 'integer', minimum: 1 },
  ],
  items: false,
} as unknown as JsonSchema;

it('uses the declared root dialect and preserves the validation options and standard formats', () => {
  expect(schemaDialect(schema)).toBe('draft-2020-12');
  expect(schemaDialect({ ...schema, $schema: schema.$schema + '#' })).toBe('draft-2020-12');
  expect(schemaDialect({ ...schema, $schema: undefined })).toBe('draft-07');
  expect(schemaDialect(undefined)).toBe('draft-07');

  const validate = createAjv(undefined, undefined, schemaDialect(schema)).compile(schema);
  expect(validate(['user@example.org', 1])).toBe(true);
  expect(validate(['broken', 0, true])).toBe(false);
  expect(validate.errors?.map(({ keyword }) => keyword).sort()).toEqual([
    'format',
    'items',
    'minimum',
  ]);

  const legacy = createAjv().compile({
    type: 'array',
    items: [{ type: 'string' }],
    additionalItems: false,
  });
  expect(legacy(['code'])).toBe(true);
  expect(legacy(['code', true])).toBe(false);
  expect(legacy.errors?.[0]?.keyword).toBe('additionalItems');
});

it.each(['draft-07', 'draft-2020-12'] as const)(
  'compares temporal bounds with offsets under %s',
  (dialect) => {
    const ajv = createAjv(undefined, undefined, dialect);
    const clock = ajv.compile({
      type: 'string',
      format: 'time',
      formatMinimum: '11:57:00+02:00',
      formatExclusiveMaximum: '12:00:00+02:00',
    });
    expect(clock('09:59:00Z')).toBe(true);
    expect(clock('10:00:00Z')).toBe(false);
    expect(clock.errors?.[0]?.keyword).toBe('formatExclusiveMaximum');
    const dateTime = ajv.compile({
      type: 'string',
      format: 'date-time',
      formatMinimum: '2026-06-15T01:00:00+02:00',
    });
    expect(dateTime('2026-06-14T23:00:00Z')).toBe(true);
    expect(dateTime('2026-06-14T22:59:00Z')).toBe(false);
  },
);

it.each(['draft-07', 'draft-2020-12'] as const)(
  'keeps recursive anonymous validators independent under %s',
  (dialect) => {
    const ajv = createAjv(undefined, undefined, dialect);
    const root: JsonSchema = {
      type: 'object',
      properties: { name: { type: 'string' }, child: { $ref: '#' } },
      required: ['name'],
    };
    Object.freeze(root);
    const first = ajv.compile(root);
    expect(first.schema).toBe(root);
    expect(first({ name: 'root', child: { name: 'leaf' } })).toBe(true);
    expect(first({ name: 'root', child: {} })).toBe(false);
    expect(first.errors?.[0]).toMatchObject({ keyword: 'required', instancePath: '/child' });
    expect(ajv.getSchema('')).toBeUndefined();

    const other = ajv.compile({
      type: 'array',
      items: { anyOf: [{ type: 'number' }, { $ref: '#' }] },
    });
    expect(other([1, [2, [3]]])).toBe(true);
    expect(other([1, ['wrong']])).toBe(false);
    expect(first({ name: 'root', child: { name: 'leaf' } })).toBe(true);
    expect(ajv.getSchema('')).toBeUndefined();
  },
);

it('discards removed recursive schemas and preserves external validator resources', () => {
  const ajv = createAjv();
  ajv.addSchema({ $id: 'urn:example:external', type: 'integer', minimum: 1 });
  const root: JsonSchema = {
    type: 'object',
    properties: {
      count: { $ref: 'urn:example:external' },
      child: { $ref: '#' },
    },
  };
  const first = ajv.compile(root);
  expect(first({ count: 2, child: { count: 1 } })).toBe(true);
  expect(first({ count: 2, child: { count: -1 } })).toBe(false);
  expect(ajv.getSchema('urn:example:external')).toBeDefined();
  expect(ajv.getSchema('')).toBeUndefined();

  ajv.removeSchema(root);
  root.required = ['count'];
  const updated = ajv.compile(root);
  expect(updated({})).toBe(false);
  expect(updated.errors?.[0]).toMatchObject({
    keyword: 'required',
    params: { missingProperty: 'count' },
  });
  expect(() => ajv.compile({ $ref: 'urn:example:unknown' })).toThrow(/urn:example:unknown/);
  expect(ajv.getSchema('')).toBeUndefined();
  expect(ajv.getSchema('urn:example:external')).toBeDefined();
});
