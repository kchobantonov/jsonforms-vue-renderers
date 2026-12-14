import type { JsonSchema } from '@jsonforms/core';
import { expect, it } from 'vitest';
import { canUnsetCompositeProperty } from '@chobantonov/jsonforms-vue-renderer-common';

const schema: JsonSchema = {
  type: 'object',
  properties: { rows: { type: 'array', items: { $ref: '#/definitions/row' } } },
  definitions: {
    row: {
      allOf: [
        { minProperties: 2 },
        {
          properties: { value: { type: 'object' }, 'escaped/key~': { type: 'array' } },
          required: ['value'],
        },
      ],
    },
  },
};

it('checks parent bounds through array items and references', () => {
  const data = { rows: [{ value: {}, 'escaped/key~': [] }] };
  expect(canUnsetCompositeProperty(data, schema, 'rows.0.value', true)).toBe(false);
  expect(canUnsetCompositeProperty(data, schema, 'rows.0.value', false)).toBe(true);
  const larger = { rows: [{ ...data.rows[0], dynamic: {} }] };
  expect(canUnsetCompositeProperty(larger, schema, 'rows.0.value', true)).toBe(true);
  expect(canUnsetCompositeProperty(larger, schema, 'rows.0.escaped/key~', true)).toBe(true);
});

it('protects the root, array indices, missing properties and dynamic keys', () => {
  const data = { rows: [{ dynamic: {} }] };
  for (const path of ['', 'rows.0', 'rows.0.value', 'rows.0.dynamic', 'rows.1.value']) {
    expect(canUnsetCompositeProperty(data, schema, path, false)).toBe(false);
  }
});

it('resolves a declared property inside a draft 2020-12 tuple element', () => {
  const tuple = {
    type: 'array',
    prefixItems: [{ type: 'object', properties: { value: { type: 'object' } } }],
  } as JsonSchema;
  expect(canUnsetCompositeProperty([{ value: {} }], tuple, '0.value', true)).toBe(true);
  expect(canUnsetCompositeProperty([{ value: {} }], tuple, '0', true)).toBe(false);
});
