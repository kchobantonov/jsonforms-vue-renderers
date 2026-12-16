import { expect, it } from 'vitest';
import { parseDemoEditorValue, type DemoEditorKind } from '../src/app/editorValue';

it.each<DemoEditorKind>(['schema', 'uischema', 'data'])(
  'reads whitespace as absent in %s',
  (kind) => {
    expect(parseDemoEditorValue(kind, ' \t\n ')).toBeUndefined();
    expect(() => parseDemoEditorValue(kind, '{')).toThrow(SyntaxError);
  },
);

it('retains all JSON values in the Data editor', () => {
  expect(parseDemoEditorValue('data', ' false ')).toBe(false);
  expect(parseDemoEditorValue('data', ' null ')).toBe(null);
  expect(parseDemoEditorValue('data', ' 0 ')).toBe(0);
  expect(parseDemoEditorValue('data', ' " " ')).toBe(' ');
});

it('accepts Boolean and object JSON Schemas', () => {
  expect(parseDemoEditorValue('schema', ' false ')).toBe(false);
  expect(parseDemoEditorValue('schema', ' true ')).toBe(true);
  expect(parseDemoEditorValue('schema', ' {} ')).toEqual({});
  for (const text of ['[]', 'null', '2', '"schema"']) {
    expect(() => parseDemoEditorValue('schema', text)).toThrow(TypeError);
  }
});

it('accepts UI schemas with an authored type', () => {
  expect(parseDemoEditorValue('uischema', '{"type":"Custom"}')).toEqual({ type: 'Custom' });
  for (const text of ['[]', 'null', 'false', '{}', '{"type":2}']) {
    expect(() => parseDemoEditorValue('uischema', text)).toThrow(TypeError);
  }
});

it.each<DemoEditorKind>(['uischemas', 'i18n', 'config'])(
  'clears the %s editor when it is empty',
  (kind) => {
    expect(parseDemoEditorValue(kind, '')).toBeUndefined();
    expect(() => parseDemoEditorValue(kind, ' \t ')).toThrow(SyntaxError);
  },
);

it.each(['config', 'i18n'] as const)('requires a JSON object in the %s editor', (kind) => {
  expect(parseDemoEditorValue(kind, '{"en":{}}')).toEqual({ en: {} });
  for (const text of ['[]', 'null', 'false', '5', '"abc"']) {
    expect(() => parseDemoEditorValue(kind, text)).toThrow(TypeError);
  }
});

it('accepts named UI schemas, ranked match descriptors, and legacy tester source', () => {
  const registry = [
    { uischema: { type: 'Control', scope: '#', name: 'detail' } },
    { uischema: { type: 'Control', scope: '#' }, match: { rank: 2, exists: true } },
    { uischema: { type: 'Control', scope: '#' }, tester: '() => 2' },
  ];
  expect(parseDemoEditorValue('uischemas', JSON.stringify(registry))).toEqual(registry);
  expect(parseDemoEditorValue('uischemas', '[]')).toEqual([]);
});

it.each([
  [{}, /expects a JSON array/],
  [[null], /entry 1 must contain a UI schema/],
  [[{ uischema: {} }], /entry 1 must contain a UI schema/],
  [[{ uischema: { type: 'Control' }, tester: 10 }], /entry 1 must provide its tester/],
  [[{ uischema: { type: 'Control' }, tester: ' ' }], /entry 1 must provide its tester/],
  [[{ uischema: { type: 'Control' }, match: { rank: -1 } }], /entry 1 contains an invalid match/],
  [[{ uischema: { type: 'Control' } }], /entry 1 must have a name/],
])('rejects an invalid registry draft (%j)', (draft, message) => {
  expect(() => parseDemoEditorValue('uischemas', JSON.stringify(draft))).toThrow(message);
});
