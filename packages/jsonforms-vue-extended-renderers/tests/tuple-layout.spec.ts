import type { Layout } from '@jsonforms/core';
import { expect, it } from 'vitest';
import { tuplePlacedPositions, tuplePositionIndex } from '../src/util/tupleLayout';

it('recognizes only complete schema-position scopes inside the declared prefix', () => {
  expect(tuplePositionIndex('#/items/0', 1)).toBe(0);
  expect(tuplePositionIndex('#/prefixItems/2', 3)).toBe(2);
  for (const scope of [
    undefined,
    '#',
    '#/items/2',
    '#/items/0/properties/name',
    '#/properties/0',
    '#/prefixItems/01',
    '#/items/-1',
    '#/items/9007199254740992',
  ]) {
    expect(tuplePositionIndex(scope, 2), String(scope)).toBeUndefined();
  }
});

it('collects references through nested layouts without walking position detail options', () => {
  const layout: Layout = {
    type: 'VerticalLayout',
    elements: [
      {
        type: 'Group',
        elements: [{ type: 'Control', scope: '#/prefixItems/2' }],
      } as Layout,
      {
        type: 'Control',
        scope: '#/prefixItems/0',
        options: {
          detail: { type: 'VerticalLayout', elements: [{ type: 'Control', scope: '#/items/1' }] },
        },
      } as Layout['elements'][number],
    ],
  };
  expect([...tuplePlacedPositions(layout, 3)]).toEqual([2, 0]);
});
