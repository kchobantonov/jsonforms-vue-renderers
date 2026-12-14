import { expect, it } from 'vitest';
import type { ControlElement, JsonSchema } from '@jsonforms/core';
import {
  cardBranchData,
  cardDiscardedData,
  cardDiscriminatorIndex,
  resolveCardChoices,
} from '@chobantonov/jsonforms-vue-renderer-common';

it('matches structured choices by value, uses the first matching entry, and drops interactive content', () => {
  const schema: JsonSchema = { enum: [{ a: true, b: 1 }, false], oneOf: [{ const: 5 }] };
  const ui: ControlElement = {
    type: 'Control',
    scope: '#',
    options: {
      format: 'cards',
      choices: [
        {
          value: { b: 1, a: true },
          label: 'Object',
          content: { type: 'VerticalLayout', elements: [{ type: 'Control', scope: '#' }] },
        },
        { value: { a: true, b: 1 }, label: 'Duplicate' },
        { value: false, label: 'Off', selectedContent: { type: 'Label', text: 'Selected' } },
      ],
    },
  };
  const { choices, values, diagnostics } = resolveCardChoices(schema, ui, schema, '', []);
  expect(choices.map((choice) => choice.label)).toEqual(['Object', 'Off']);
  expect(choices[0].content).toBeUndefined();
  expect(choices[1].selectedContent).toMatchObject({ text: 'Selected' });
  expect(values).toEqual(schema.enum);
  expect(diagnostics.map(({ code }) => code)).toEqual(['choice.duplicateIdentifier']);
});

it('preserves enclosing fields and excludes only valid discriminator values from complex confirmation', () => {
  const oneOf = [
    { properties: { kind: { const: 'email' }, address: { type: 'string' } } },
    { properties: { kind: { const: 'postal' }, street: { type: 'string' } } },
  ] satisfies JsonSchema[];
  const schema = { properties: { shared: { type: 'string' } }, oneOf } satisfies JsonSchema;
  const previous = { kind: 'email', address: 'a@example.com', shared: 'kept' };
  expect(cardDiscriminatorIndex(oneOf, { kind: 'email' })).toBe(0);
  expect(cardDiscriminatorIndex(oneOf, { kind: 'invalid' })).toBe(-1);
  expect(cardDiscardedData(previous, schema, oneOf, true)).toEqual({ address: 'a@example.com' });
  expect(cardDiscardedData({ kind: 'invalid' }, schema, oneOf, true)).toEqual({ kind: 'invalid' });
  expect(cardDiscardedData(previous, schema, oneOf)).toEqual({
    kind: 'email',
    address: 'a@example.com',
  });
  expect(cardBranchData(previous, { kind: 'postal', shared: 'default' }, schema)).toEqual({
    kind: 'postal',
    shared: 'kept',
  });
});
