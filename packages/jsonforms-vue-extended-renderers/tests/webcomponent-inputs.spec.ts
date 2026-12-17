import { describe, expect, it } from 'vitest';
import { parseBoolean, parseData, parseJson, parseMode } from '../src/webcomponent/parse';

describe('Web Component input parsing', () => {
  it('accepts both parsed properties and JSON attributes and preserves valid falsy values', () => {
    const fallback = { name: 'Fallback' };
    const data = { name: 'Ada' };
    expect(parseJson(JSON.stringify(data), fallback)).toEqual(data);
    expect(parseJson(data, fallback)).toBe(data);
    for (const value of ['', 'malformed JSON', undefined, null]) {
      expect(parseJson(value, fallback)).toBe(fallback);
    }
    expect(parseJson('null', fallback)).toBeNull();
    expect(parseJson('false', fallback)).toBe(false);
    expect(parseJson(0, fallback)).toBe(0);
  });

  it.each(['plain text', 'null', 'false', '3', '{}', ''])(
    'preserves the text %j when encoded as a JSON string',
    (value) => {
      expect(parseData(JSON.stringify(value))).toBe(value);
    },
  );

  it('preserves unencoded ordinary strings and nullish data', () => {
    expect(parseData('plain text')).toBe('plain text');
    expect(parseData(null)).toBeNull();
    expect(parseData(undefined)).toBeUndefined();
  });

  it('parses boolean and color mode attributes', () => {
    expect(parseBoolean('', false)).toBe(true);
    expect(parseBoolean('false', true)).toBe(false);
    expect(parseMode('auto')).toBe('system');
    expect(parseMode(true)).toBe('dark');
  });
});
