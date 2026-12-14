import { type JsonFormsSubStates, type JsonSchema } from '@jsonforms/core';
import type { Ajv } from 'ajv';
import { shallowReactive } from 'vue';
import { expect, it } from 'vitest';
import { createAjv } from '../src/core/validate';
import { formRuleValidator } from '../src/util/ruleValidator';

function formWith(ajv: Ajv, schema?: JsonSchema) {
  const form = shallowReactive({ core: { ajv, schema } });
  const update = (updates: Partial<typeof form.core>) => {
    form.core = { ...form.core, ...updates };
  };
  return { validate: formRuleValidator(form as JsonFormsSubStates), update };
}

it('keeps the form resource and compiled rule separate across shared validator instances', () => {
  const host = createAjv();
  host.addSchema({ const: 'host' }, '/');
  const hostAlias = host.getSchema('/');
  const schema = (kind: string): JsonSchema => ({
    $id: 'https://example.invalid/configuration',
    type: 'object',
    properties: { kind: { const: kind } },
    required: ['kind'],
  });
  // An authored ID is preserved in each context, even if two forms use it.
  const first = formWith(host, schema('first'));
  const second = formWith(host, schema('second'));
  const condition = { $ref: '/#' };
  const item = { $ref: '/#/properties/kind' };
  expect(first.validate(condition, { kind: 'first' })).toBe(true);
  expect(second.validate(condition, { kind: 'second' })).toBe(true);
  expect(first.validate(item, 'second')).toBe(false);
  expect(second.validate(item, 'first')).toBe(false);

  first.update({ schema: schema('changed') });
  expect(first.validate(condition, { kind: 'first' })).toBe(false);
  expect(first.validate(condition, { kind: 'changed' })).toBe(true);
  expect(second.validate(condition, { kind: 'second' })).toBe(true);
  expect(host.getSchema('/')).toBe(hostAlias);
  expect(host.getSchema('https://example.invalid/configuration')).toBeUndefined();
});

it('keeps relative, internal, and external reference bases and host formats in draft 2020-12', () => {
  const host = createAjv(undefined, undefined, 'draft-2020-12');
  host.addFormat('booking-code', /^BK-\d+$/);
  host.addSchema({
    $id: 'https://example.invalid/bookings/address',
    type: 'string',
    format: 'booking-code',
  });
  const root = {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: 'https://example.invalid/bookings/form',
    $defs: { lookup: { $ref: 'address' } },
    type: 'array',
    prefixItems: [{ $ref: '#/$defs/lookup' }],
    items: false,
  } as unknown as JsonSchema;
  const { validate } = formWith(host, root);
  const condition = {
    $id: 'https://example.invalid/rules/choice',
    allOf: [{ $ref: '/#/prefixItems/0' }, { type: 'string', minLength: 5 }],
  };
  expect(validate(condition, 'BK-12')).toBe(true);
  expect(validate(condition, 'BK-1')).toBe(false);
  expect(validate(condition, 'other')).toBe(false);
  expect(validate({ $ref: '/#' }, ['BK-12'])).toBe(true);
  expect(validate({ $ref: '/#' }, ['BK-12', 'BK-34'])).toBe(false);
  expect(host.getSchema('/')).toBeUndefined();
});

it('responds when a registered reference or the form validator changes', () => {
  const key = 'https://example.invalid/dependency';
  const host = createAjv();
  const { validate, update } = formWith(host, { $ref: key });
  const condition = { $ref: '/#' };
  expect(() => validate(condition, 'first')).toThrow(key);
  host.addSchema({ const: 'first' }, key);
  expect(validate(condition, 'first')).toBe(true);
  host.removeSchema(key).addSchema({ const: 'replacement' }, key);
  expect(validate(condition, 'first')).toBe(false);
  expect(validate(condition, 'replacement')).toBe(true);
  const other = createAjv().addSchema({ const: 'other' }, key);
  update({ ajv: other });
  expect(validate(condition, 'other')).toBe(true);
  update({ schema: false as unknown as JsonSchema });
  expect(validate(condition, 'other')).toBe(false);
});
