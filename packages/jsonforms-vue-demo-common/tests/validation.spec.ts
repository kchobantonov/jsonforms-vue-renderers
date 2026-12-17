import { createAjv } from '@jsonforms/core';
import { expect, it } from 'vitest';
import { formatValidationErrors, useDemoValidation } from '../src/app/validation';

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

it('keeps schema errors, additional errors, and pending validation separate', () => {
  const { validation, onValidityChange } = useDemoValidation();
  const error = {
    instancePath: '/name',
    schemaPath: '#/properties/name/minLength',
    keyword: 'minLength',
    params: { limit: 3 },
    message: 'is too short',
  };
  onValidityChange({
    current: true,
    valid: false,
    errors: [error],
    additionalErrors: [{ ...error, keyword: 'server', message: 'is already used' }],
    pending: true,
  });
  expect(validation.value).toEqual({
    errorCount: 2,
    label: 'Schema errors: 1, Additional errors: 1, Validation pending',
    groups: [
      { title: 'Schema errors', count: 1, messages: ['Name: is too short'] },
      { title: 'Additional errors', count: 1, messages: ['Name (Server): is already used'] },
    ],
    pending: true,
    statusText: 'Validation pending',
  });
  onValidityChange({
    current: false,
    valid: false,
    errors: [],
    additionalErrors: [],
    pending: false,
  });
  expect(validation.value).toEqual({
    errorCount: 0,
    label: 'Schema not validated',
    groups: [],
    pending: false,
    statusText: 'Schema not validated',
  });
});

it('distinguishes matching validation rules across nested fields and producers', () => {
  const error = { schemaPath: '#/items/properties/name/minLength', message: 'too short' };
  expect(
    formatValidationErrors([
      { ...error, instancePath: '/contacts/0/name' },
      { ...error, instancePath: '/contacts/1/name' },
      { ...error, instancePath: '/contacts/1/name', keyword: 'server' },
      { ...error, instancePath: '/contacts/1/name', params: { source: 'monaco' } },
    ]),
  ).toEqual([
    'Name (/contacts/0/name), Name (/contacts/1/name): too short',
    'Name (/contacts/1/name) (Server): too short',
    'Name (/contacts/1/name) (Monaco): too short',
  ]);
  expect(
    formatValidationErrors([
      { instancePath: '/contacts/0', params: { missingProperty: 'mail~box/address' } },
    ]),
  ).toEqual(['Mail~box/address (/contacts/0/mail~0box~1address): Invalid value']);
});
