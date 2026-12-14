export type DemoEditorKind = 'schema' | 'uischema' | 'uischemas' | 'i18n' | 'config' | 'data';

export function parseDemoEditorValue(kind: DemoEditorKind, text: string) {
  const allowWhitespace = kind === 'schema' || kind === 'uischema' || kind === 'data';
  const empty = (allowWhitespace ? text.trim() : text) === '';
  return empty ? undefined : JSON.parse(text);
}
