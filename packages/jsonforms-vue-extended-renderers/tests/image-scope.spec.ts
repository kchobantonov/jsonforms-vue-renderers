import type { JsonSchema } from '@jsonforms/core';
import { expect, it } from 'vitest';
import { imageScopePermitsString, resolveImageScope } from '../src/util/imageScope';

it.each<[JsonSchema | boolean | undefined, boolean]>([
  [false, false],
  [true, true],
  [undefined, false],
  [{ enum: [null, 1] }, false],
  [{ enum: [null, 'badge.png'] }, true],
  [{ allOf: [{ type: 'string' }, { type: 'number' }] }, false],
  [{ anyOf: [{ type: 'null' }, { type: 'string', maxLength: 10 }] }, true],
  [{ oneOf: [{ type: 'string' }, { type: ['string', 'null'] }] }, false],
  [{ oneOf: [{ type: 'string', minLength: 10 }, { type: 'string' }] }, true],
  [{ not: { type: 'string', description: 'No text' } }, false],
  [{ not: { type: 'string', pattern: '^private-' } }, true],
])('checks string admissibility for %j', (schema, permitsString) => {
  expect(imageScopePermitsString(schema, {})).toBe(permitsString);
});

it('follows local references in composed scopes and terminates on a recursive reference', () => {
  const schema: JsonSchema = {
    definitions: {
      numeric: { type: 'number' },
      recursive: { type: 'number', allOf: [{ $ref: '#/definitions/recursive' }] },
    },
    properties: {
      count: { allOf: [{ $ref: '#/definitions/numeric' }] },
      recursiveCount: { $ref: '#/definitions/recursive' },
    },
  };
  for (const key of ['count', 'recursiveCount']) {
    const scoped = resolveImageScope(schema, `#/properties/${key}`, schema);
    expect(scoped).toBeDefined();
    expect(imageScopePermitsString(scoped, schema)).toBe(false);
  }
});
