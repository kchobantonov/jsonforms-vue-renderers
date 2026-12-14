import { containsRemovalGuard } from '@chobantonov/jsonforms-vue-renderer-common';
import { expect, it } from 'vitest';
import { createAjv } from '../src/core/validate';

it('preserves the draft-07 minimum and resolves matches against the root schema', () => {
  const schema = { contains: { $ref: '#/definitions/containsMatch' }, minContains: 0 };
  const root = { definitions: { containsMatch: { const: 'match' } } };
  const canRemove = containsRemovalGuard(createAjv(), schema, root);

  expect(canRemove?.(['keep', 'match'], [0])).toBe(true);
  expect(canRemove?.(['keep', 'match'], [1])).toBe(false);
  expect(canRemove?.(['keep'], [0])).toBe(true);
});

it('uses the 2020-12 minimum for single and bulk deletion, regardless of the maximum', () => {
  const ajv = createAjv(undefined, undefined, 'draft-2020-12');
  const schema = { contains: { const: 1 }, minContains: 2, maxContains: 2 };
  const canRemove = containsRemovalGuard(ajv, schema, schema);

  expect(canRemove?.([1, 1, 1, 2], [0])).toBe(true);
  expect(canRemove?.([1, 1, 1, 2], [0, 1])).toBe(false);
  expect(canRemove?.([1, 1, 2], [2])).toBe(true);
  expect(canRemove?.([1, 2], [0])).toBe(true);
  expect(containsRemovalGuard(ajv, { ...schema, minContains: 0 }, schema)).toBeUndefined();
});

it('leaves data intact and permits deletion when a validation probe transforms the input', () => {
  const ajv = createAjv(undefined, { coerceTypes: true });
  const schema = { contains: { properties: { count: { type: 'integer' } } } };
  const canRemove = containsRemovalGuard(ajv, schema, schema);
  const values = [{ count: '1' }];
  expect(canRemove?.(values, [0])).toBe(true);
  expect(values).toEqual([{ count: '1' }]);
});

it('leaves context-dependent matching to the document validator', () => {
  const schema = { contains: { const: { $data: '/match' } } };
  expect(containsRemovalGuard(createAjv(), schema, schema)).toBeUndefined();
});
