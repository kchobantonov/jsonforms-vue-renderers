import type { JsonSchema7 } from '@jsonforms/core';
import { expect, it } from 'vitest';
import { allOfFields, allOfReferenceView } from '../src/util/allOfFields';

it('projects the required keys and preserves both constraints on a nested field', () => {
  const lower = { type: 'number', minimum: 2, default: 4 } satisfies JsonSchema7;
  const upper = { maximum: 7, readOnly: true } satisfies JsonSchema7;
  const schema: JsonSchema7 = {
    definitions: {
      limit: {
        readOnly: true,
        properties: { item: { properties: { count: upper }, required: ['count'] } },
        required: ['item'],
      },
    },
    properties: { item: { type: 'object', properties: { count: lower } } },
    allOf: [{ $ref: '#/definitions/limit' }],
  };
  const view = allOfFields(schema, schema);
  expect(view).toMatchObject({
    readOnly: true,
    required: ['item'],
    properties: {
      item: {
        required: ['count'],
        properties: { count: { allOf: [lower, upper], default: 4, readOnly: true } },
      },
    },
  });
  expect(view.allOf).toBe(schema.allOf);
  expect(schema.required).toBeUndefined();
  expect(allOfFields(view, schema)).toBe(view);
  expect(allOfFields(schema, schema)).toBe(view);
});

it('terminates when static conjuncts reference their enclosing schema', () => {
  const schema: JsonSchema7 = {
    properties: { value: { type: 'string' } },
    allOf: [{ $ref: '#' }],
  };
  expect(allOfFields(schema, schema)).toMatchObject({ properties: schema.properties });
});

it('retains separate enclosing fields and authored branch order on a reference', () => {
  const target: JsonSchema7 = {
    type: 'object',
    properties: { name: { type: 'string' } },
    allOf: [{ properties: { email: { type: 'string' } } }],
  };
  const schema: JsonSchema7 = {
    $ref: '#/definitions/target',
    definitions: { target },
    properties: { name: { minLength: 2 }, alias: { type: 'string' } },
    required: ['alias'],
    allOf: [{ properties: { phone: { type: 'string' } } }],
  };
  const view = allOfReferenceView(target, schema, schema);
  expect(view).toMatchObject({
    type: 'object',
    properties: { name: { allOf: [{ type: 'string' }, { minLength: 2 }] } },
    required: ['alias'],
    allOf: [...target.allOf!, ...schema.allOf!],
  });
  expect(Object.keys(view.properties ?? {})).toEqual(['name', 'alias']);
  expect(view.$ref).toBeUndefined();
});

it('leaves ignored reference siblings out of combined fields and annotations', () => {
  const schema: JsonSchema7 = {
    definitions: { target: { properties: { name: { type: 'string' } } } },
    allOf: [
      {
        $ref: '#/definitions/target',
        readOnly: true,
        properties: { alias: { type: 'string' } },
        required: ['alias'],
      },
    ],
  };
  expect(allOfFields(schema, schema)).toMatchObject({ readOnly: true, required: ['alias'] });
  const legacy = allOfFields(schema, schema, true) as JsonSchema7;
  expect(legacy.properties).toEqual({ name: { type: 'string' } });
  expect(legacy.required).toEqual([]);
  expect(legacy.readOnly).toBeUndefined();
});
