import { expect, it } from 'vitest';
import { parseDemoEditorValue, type DemoEditorKind } from '../src/app/editorValue';

it.each<DemoEditorKind>(['schema', 'uischema', 'data'])(
  'reads whitespace as absent in %s',
  (kind) => {
    expect(parseDemoEditorValue(kind, ' \t\n ')).toBeUndefined();
    expect(parseDemoEditorValue(kind, ' false ')).toBe(false);
    expect(parseDemoEditorValue(kind, ' null ')).toBe(null);
    expect(parseDemoEditorValue(kind, ' 0 ')).toBe(0);
    expect(parseDemoEditorValue(kind, ' " " ')).toBe(' ');
    expect(() => parseDemoEditorValue(kind, '{')).toThrow(SyntaxError);
  },
);

it.each<DemoEditorKind>(['uischemas', 'i18n', 'config'])(
  'clears the %s editor when it is empty',
  (kind) => {
    expect(parseDemoEditorValue(kind, '')).toBeUndefined();
    expect(() => parseDemoEditorValue(kind, ' \t ')).toThrow(SyntaxError);
  },
);
