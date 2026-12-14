import { defaultTranslator, type JsonSchema, type Translator } from '@jsonforms/core';
import { expect, it } from 'vitest';
import { compositeSummary } from '@chobantonov/jsonforms-vue-renderer-common';

const schema: JsonSchema = {
  title: 'Contact',
  type: 'object',
  properties: { city: { type: 'string', title: 'City' } },
};
const city = { type: 'Control', scope: '#/properties/city' };

it('distinguishes generated object descriptions from literal preview data', () => {
  const describe = (data: unknown) =>
    compositeSummary(data, city, schema, schema, defaultTranslator);
  expect(describe(null)).toEqual({ text: 'Not set', generated: true });
  expect(describe({})).toEqual({ text: 'Empty object', generated: true });
  expect(describe({ city: '   ', phone: '123' })).toEqual({
    text: 'City not specified',
    generated: true,
  });
  expect(describe({ city: 'Contact' })).toEqual({ text: 'Contact', generated: false });
  expect(describe({ city: 0 })).toEqual({ text: '0', generated: false });
  expect(describe({ city: false })).toEqual({ text: 'false', generated: false });
  expect(compositeSummary({ city: 'Paris' }, undefined, schema, schema, defaultTranslator)).toEqual(
    {
      text: 'Contact',
      generated: true,
    },
  );
});

it('uses localized field labels and exact property names in summary scopes', () => {
  const t: Translator = (key, fallback) =>
    ({
      'contact-city.label': 'Town',
      'composite.summary.unspecified': 'Missing {label}',
    })[key] ?? fallback;
  expect(
    compositeSummary({ city: null }, { ...city, i18n: 'contact-city' }, schema, schema, t),
  ).toEqual({ text: 'Missing Town', generated: true });
  expect(
    compositeSummary(
      { 'office.city/~': 'Paris' },
      { type: 'Control', scope: '#/properties/office.city~1~0' },
      schema,
      schema,
      t,
    ),
  ).toEqual({ text: 'Paris', generated: false });
});

it('localizes array counts and retains scalar previews with the remaining count', () => {
  const array: JsonSchema = { type: 'array' };
  const t: Translator = (key, fallback) =>
    ({
      'composite.summary.item': '{count} entry',
      'composite.summary.items': '{count} entries',
      'composite.summary.more': 'plus {count}',
    })[key] ?? fallback;
  const describe = (value: unknown, scope?: string) =>
    compositeSummary(value, scope ? { type: 'Control', scope } : undefined, array, array, t);
  expect(describe([])).toEqual({ text: '0 entries', generated: true });
  expect(describe([{}], city.scope)).toEqual({ text: '1 entry', generated: true });
  expect(describe([0, false, true], '#')).toEqual({ text: '0, false plus 1', generated: false });
});
