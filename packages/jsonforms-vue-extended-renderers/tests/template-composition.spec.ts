import type { JsonFormsUISchemaRegistryEntry, UISchemaElement } from '@jsonforms/core';
import { expect, it, vi } from 'vitest';
import {
  mergeTemplateSlotContents,
  resolveSlotUISchema,
  resolveTemplateUISchema,
  templateMatches,
  toTemplateSlotContents,
} from '../src/core/template';
import { parseAndTransformUISchemaRegistryEntries } from '../src/util/uischema';

const label = (text: string, name?: string) => ({ type: 'Label', text, name });

it('keeps named registrations separate from ranked tester selection', () => {
  const first = label('First', 'Reusable');
  const tester = vi.fn(() => 100);
  const registry = parseAndTransformUISchemaRegistryEntries([
    { uischema: first },
    { tester, uischema: label('Second', 'Reusable') },
    { uischema: label('Ignored') },
  ]);
  expect(registry).toHaveLength(2);
  expect(resolveTemplateUISchema(registry, { type: 'Template', name: 'Reusable' })).toBe(first);
  expect(templateMatches(registry, 'reusable')).toEqual([]);
  expect(templateMatches(registry, undefined)).toEqual([]);
  expect(registry[0].tester({}, '#', '')).toBe(-1);
  expect(tester).not.toHaveBeenCalled();
  const inherited = Object.assign(Object.create({ name: 'Inherited' }), { type: 'Label' });
  const external: JsonFormsUISchemaRegistryEntry[] = [{ tester, uischema: inherited }];
  expect(templateMatches(external, 'Inherited')).toEqual([]);
});

it('matches serialized registry entries by literal schema values and scope', () => {
  const uischema = label('Matched');
  const [value, missing] = parseAndTransformUISchemaRegistryEntries(
    JSON.stringify([
      {
        uischema,
        match: {
          rank: 10,
          schemaPointer: '/properties/a~1b~0c/const',
          schemaPath: '#/properties/address',
          equals: false,
        },
      },
      {
        uischema,
        match: {
          rank: 11,
          schemaPointer: '/title',
          exists: false,
          notSchemaPath: '#/properties/default',
        },
      },
    ]),
  );
  const schema = { properties: { 'a/b~c': { const: false } } };
  expect(value.tester(schema, '#/properties/address', 'address')).toBe(10);
  expect(value.tester(schema, '#/properties/contact', 'contact')).toBe(-1);
  expect(
    value.tester({ properties: { 'a/b~c': { const: 0 } } }, '#/properties/address', 'address'),
  ).toBe(-1);
  expect(missing.tester(Object.create({ title: 'Inherited' }), '#', '')).toBe(11);
  expect(missing.tester({ title: '' }, '#', '')).toBe(-1);
  expect(missing.tester({}, '#/properties/default', 'default')).toBe(-1);
});

it('merges only named caller children with exact own-key lookup', () => {
  const duplicate = vi.fn();
  const caller = [
    label('Ignored'),
    label('Earlier', 'constructor'),
    label('Later', 'constructor'),
    label('Own prototype name', '__proto__'),
  ];
  const inherited = toTemplateSlotContents([label('Inherited', 'body')]);
  const slots = mergeTemplateSlotContents(inherited, toTemplateSlotContents(caller, duplicate));
  const fallback: UISchemaElement = label('First fallback');
  const elements = [fallback, label('Unused fallback')];
  expect(duplicate).toHaveBeenCalledExactlyOnceWith('constructor');
  expect(resolveSlotUISchema({ type: 'Slot', name: 'constructor', elements }, slots)).toBe(
    caller[2],
  );
  expect(resolveSlotUISchema({ type: 'Slot', name: '__proto__' }, slots)).toBe(caller[3]);
  expect(resolveSlotUISchema({ type: 'Slot', name: 'body' }, slots)).toBe(inherited.body);
  expect(resolveSlotUISchema({ type: 'Slot', name: 'toString', elements }, slots)).toBe(fallback);
  expect(resolveSlotUISchema({ type: 'Slot', name: 'hasOwnProperty' }, slots)).toBeUndefined();
  expect(resolveSlotUISchema({ type: 'Slot', elements }, slots)).toBe(fallback);
});
