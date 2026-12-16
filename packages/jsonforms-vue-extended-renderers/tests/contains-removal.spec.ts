import { containsRemovalGuard } from '@chobantonov/jsonforms-vue-renderer-common';
import type { JsonSchema } from '@jsonforms/core';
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

it('ignores unrelated document expressions but follows references used by the match', () => {
  const schema = { contains: { $ref: '#/definitions/match' } };
  const root: JsonSchema = {
    type: 'object',
    properties: { context: { const: { $data: '/target' } } },
    definitions: { match: { const: 'match' } },
  };
  const ajv = createAjv(undefined, { $data: true });
  expect(containsRemovalGuard(ajv, schema, root)?.(['match', 'other'], [0])).toBe(false);
  const dependent = { ...root, definitions: { match: { const: { $data: '/target' } } } };
  expect(containsRemovalGuard(ajv, schema, dependent)).toBeUndefined();
});

it('protects each satisfied minimum in a conjunction through a local array-schema reference', () => {
  const ajv = createAjv(undefined, undefined, 'draft-2020-12');
  const secondMinimum = { contains: { const: 'second' }, minContains: 2 };
  const schema: JsonSchema = {
    type: 'array',
    allOf: [{ $ref: '#/$defs/first~1group' }, secondMinimum],
  };
  const root = {
    type: 'object' as const,
    $defs: {
      'first/group': {
        allOf: [
          { contains: { $ref: '#/$defs/firstMatch' } },
          { contains: { const: 'optional' }, minContains: 0 },
        ],
      },
      firstMatch: { const: 'first' },
    },
  };
  const canRemove = containsRemovalGuard(ajv, schema, root);
  const values = ['first', 'second', 'optional'];
  expect(canRemove?.(values, [0])).toBe(false);
  expect(canRemove?.(values, [1, 2])).toBe(true);
  expect(canRemove?.(['first', 'second', 'second'], [1])).toBe(false);
});

it('leaves alternative and embedded-resource matching to the document validator', () => {
  const schema = { anyOf: [{ contains: { const: 'first' } }, { contains: { const: 'second' } }] };
  const embedded = {
    definitions: {
      resource: { $id: 'nested', contains: { $ref: '#/definitions/match' } },
      match: { const: 'outer' },
    },
  };
  const ajv = createAjv();
  expect(containsRemovalGuard(ajv, schema, schema)).toBeUndefined();
  expect(containsRemovalGuard(ajv, { $ref: '#/definitions/resource' }, embedded)).toBeUndefined();
});
