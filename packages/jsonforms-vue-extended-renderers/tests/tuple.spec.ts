import type { JsonSchema } from '@jsonforms/core';
import { describe, expect, it, vi } from 'vitest';
import {
  fillTuplePrefix,
  prepareTupleAppend,
  tupleDefinition,
  tupleEditorSchema,
  tupleEmptyValue,
  tupleInitialValue,
  tupleTester,
} from '@chobantonov/jsonforms-vue-renderer-common';

describe('tuple definition', () => {
  it('selects positional tuples and only opts uniform fixed arrays in explicitly', () => {
    const sibling: JsonSchema = {
      type: 'array',
      items: { type: 'number' },
      minItems: 2,
      maxItems: 2,
    };
    const ui = { type: 'Control', scope: '#/properties/value' };
    const root: JsonSchema = { type: 'object', properties: { value: sibling } };
    expect(tupleTester(ui, root, { rootSchema: root, config: {} })).toBe(-1);
    const explicit = { ...ui, options: { variant: 'tuple' } };
    expect(tupleTester(explicit, root, { rootSchema: root, config: {} })).toBe(25);
    expect(tupleDefinition(sibling, true)).toEqual({
      prefix: [sibling.items, sibling.items],
      tail: false,
    });
    expect(tupleDefinition({ ...sibling, maxItems: 3 }, true)).toBeUndefined();
    expect(tupleDefinition({ type: 'string' }, true)).toBeUndefined();
  });

  it('preserves the dialect-specific trailing schema', () => {
    const first = { type: 'boolean' } as JsonSchema;
    const other = { type: 'integer' } as JsonSchema;
    expect(tupleDefinition({ type: 'array', items: [first], additionalItems: other })).toEqual({
      prefix: [first],
      tail: other,
    });
    // JsonSchema in core still describes draft 4/7; the runtime accepts prefixItems.
    const modern = { type: 'array', prefixItems: [first], items: false };
    expect(tupleDefinition(modern as unknown as JsonSchema)).toEqual({
      prefix: [first],
      tail: false,
    });
  });
});

it('fills only preceding gaps and copies schema defaults without changing the input', () => {
  const root: JsonSchema = {
    definitions: { city: { type: 'object', default: { labels: ['Paris'] } } },
  };
  const prefix: JsonSchema[] = [
    { $ref: '#/definitions/city' },
    { type: 'string' },
    { type: 'number' },
  ];
  const original: unknown[] = [];
  const result = fillTuplePrefix(original, 2, prefix, root);
  expect(result).toEqual({ next: [{ labels: ['Paris'] }, ''] });
  if (!result.next) throw new Error('No tuple prefix was filled');
  const copiedValue = result.next[0] as { labels: string[] };
  copiedValue.labels.push('Rome');
  expect(root.definitions?.city.default).toEqual({ labels: ['Paris'] });
  expect(original).toEqual([]);
  expect(
    fillTuplePrefix([], 2, [{ type: ['number', 'string'] }, { type: 'number' }], root),
  ).toEqual({ missing: 1 });
  expect(tupleEmptyValue({ type: 'integer' })).toBeUndefined();
  expect(tupleEmptyValue({ type: 'string', default: 'supplied' })).toBe('');
});

it('initializes temporal values from the schema while preserving explicit defaults and ordinary string clear', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-10-01T14:30:12.123Z'));
  const date: JsonSchema = { type: 'string', format: 'date' };
  const time: JsonSchema = { type: 'string', format: 'time' };
  const instant: JsonSchema = { type: 'string', format: 'date-time' };
  const root: JsonSchema = { definitions: { date } };
  try {
    expect(fillTuplePrefix([], 3, [{ $ref: '#/definitions/date' }, time, instant], root)).toEqual({
      next: ['2026-10-01', '14:30:12', '2026-10-01T14:30:12.123Z'],
    });
    expect(tupleInitialValue({ ...date, default: '2020-04-05' }, root)).toBe('2020-04-05');
    expect(tupleInitialValue({ type: 'string' }, root)).toBe('');
    expect(tupleEmptyValue(date)).toBe('');
  } finally {
    vi.useRealTimers();
  }
});

it('initializes singleton type declarations and follows references for tail defaults', () => {
  const root: JsonSchema = {
    definitions: {
      anyValue: {},
      ambiguous: { type: ['integer', 'null'] },
      empty: { type: ['null'], default: null },
    },
  };
  const prefix: JsonSchema[] = [{ type: ['string'] }, { type: ['integer'] }];
  expect(prepareTupleAppend([], prefix, { $ref: '#/definitions/anyValue' }, root)).toEqual({
    kind: 'ready',
    next: ['', 0, ''],
  });
  expect(prepareTupleAppend([], prefix, { $ref: '#/definitions/empty' }, root)).toEqual({
    kind: 'ready',
    next: ['', 0, null],
  });
  expect(prepareTupleAppend([], prefix, { $ref: '#/definitions/ambiguous' }, root)).toEqual({
    kind: 'missing-initial-type',
  });
  expect(prepareTupleAppend([], [{ $ref: '#/definitions/ambiguous' }], true, root)).toEqual({
    kind: 'missing-prefix',
    position: 1,
  });
  expect(tupleEmptyValue({ type: ['string'] })).toBe('');
});

it('projects singleton types into ordinary editors and preserves the authored schema', () => {
  const object: JsonSchema = { type: ['object'], properties: { code: { type: 'string' } } };
  expect(tupleEditorSchema(object, 'Item 1')).toEqual({
    ...object,
    type: 'object',
    title: 'Item 1',
  });
  expect(object.type).toEqual(['object']);
  const union: JsonSchema = { type: ['string', 'null'], format: 'date' };
  expect(tupleEditorSchema(union, 'Item 2')).toEqual({ ...union, title: 'Item 2' });
});
