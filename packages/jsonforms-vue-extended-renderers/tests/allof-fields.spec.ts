import type { JsonSchema7 } from '@jsonforms/core';
import { expect, it } from 'vitest';
import { allOfFields } from '../src/util/allOfFields';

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
