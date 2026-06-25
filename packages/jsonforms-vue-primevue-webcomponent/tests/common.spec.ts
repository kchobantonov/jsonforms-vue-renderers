import { describe, expect, it } from 'vitest';
import {
  parseBoolean,
  parseData,
  parseJson,
  parseMode,
} from '@chobantonov/jsonforms-vue-extended-renderers';

describe('web component input parsing', () => {
  it('accepts both properties and JSON attributes', () => {
    expect(parseJson('{"name":"Ada"}', {})).toEqual({ name: 'Ada' });
    expect(parseJson({ name: 'Ada' }, {})).toEqual({ name: 'Ada' });
    expect(parseData('plain text')).toBe('plain text');
  });

  it('parses boolean and color mode attributes', () => {
    expect(parseBoolean('', false)).toBe(true);
    expect(parseBoolean('false', true)).toBe(false);
    expect(parseMode('auto')).toBe('system');
    expect(parseMode(true)).toBe('dark');
  });
});
