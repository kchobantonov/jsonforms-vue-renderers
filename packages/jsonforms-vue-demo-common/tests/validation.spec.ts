import { createAjv } from '@jsonforms/core';
import { expect, it } from 'vitest';
import { formatValidationErrors } from '../src/app/validation';

it('labels Ajv errors for missing and escaped literal properties', () => {
  const validate = createAjv().compile({
    type: 'object',
    required: ['missing/property~1%'],
    properties: { 'discount%20/~': { type: 'string', minLength: 3 } },
  });
  expect(validate({ 'discount%20/~': 'x' })).toBe(false);
  expect(formatValidationErrors(validate.errors ?? [])).toEqual([
    "Missing/property~1%: must have required property 'missing/property~1%'",
    'Discount%20/~: must NOT have fewer than 3 characters',
  ]);
});

it('groups matching rules and preserves titles, fallback messages, and distinct errors', () => {
  expect(
    formatValidationErrors([
      { schemaPath: '#/minLength', instancePath: '/contactName', message: 'too short' },
      { schemaPath: '#/minLength', instancePath: '/contactName', message: 'too short' },
      { schemaPath: '#/minLength', schema: { title: 'Billing name' }, message: 'too short' },
      { schemaPath: '#/minLength', instancePath: '/contactName', message: 'required' },
      {},
      { instancePath: '/postal_code' },
    ]),
  ).toEqual([
    'Contact Name, Billing name: too short',
    'Contact Name: required',
    'Form: Invalid value',
    'Postal code: Invalid value',
  ]);
});
