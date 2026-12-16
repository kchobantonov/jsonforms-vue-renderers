import { isUISchemaRegistryMatch } from '@chobantonov/jsonforms-vue-extended-renderers';

export type DemoEditorKind = 'schema' | 'uischema' | 'uischemas' | 'i18n' | 'config' | 'data';

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function isDemoJsonSchema(value: unknown) {
  return isRecord(value) || typeof value === 'boolean';
}

export function isDemoUiSchema(value: unknown): value is Record<string, unknown> {
  return isRecord(value) && typeof value.type === 'string';
}

const editorShapes: Partial<
  Record<
    DemoEditorKind,
    {
      accepts: (value: unknown) => boolean;
      message: string;
    }
  >
> = {
  schema: {
    accepts: isDemoJsonSchema,
    message: 'The Schema editor expects a JSON Schema object or boolean.',
  },
  uischema: {
    accepts: isDemoUiSchema,
    message: 'The UI Schema editor expects a UI schema with a type.',
  },
  config: { accepts: isRecord, message: 'The config editor expects a JSON object.' },
  i18n: { accepts: isRecord, message: 'The internationalization editor expects a JSON object.' },
};

function registrySelectorIssue({ tester, match }: Record<string, unknown>, name: unknown) {
  if (tester != null && (typeof tester !== 'string' || !tester.trim())) {
    return 'must provide its tester as a nonempty string.';
  }
  if (match !== undefined && !isUISchemaRegistryMatch(match)) {
    return 'contains an invalid match descriptor.';
  }
  if (tester == null && match === undefined && typeof name !== 'string') {
    return 'must have a name, a match descriptor, or a tester.';
  }
}

function registryEntryIssue(entry: unknown) {
  if (!isRecord(entry) || !isDemoUiSchema(entry.uischema)) {
    return 'must contain a UI schema with a type.';
  }
  return registrySelectorIssue(entry, entry.uischema.name);
}

function validateRegistryDraft(value: unknown) {
  if (!Array.isArray(value)) throw new TypeError('The UI Schemas editor expects a JSON array.');
  for (const [index, entry] of value.entries()) {
    const issue = registryEntryIssue(entry);
    if (issue) throw new TypeError(`UI Schemas entry ${index + 1} ${issue}`);
  }
}

export function parseDemoEditorValue(kind: DemoEditorKind, text: string) {
  const allowWhitespace = kind === 'schema' || kind === 'uischema' || kind === 'data';
  const empty = (allowWhitespace ? text.trim() : text) === '';
  if (empty) return undefined;
  const value = JSON.parse(text);
  if (kind === 'uischemas') validateRegistryDraft(value);
  const shape = editorShapes[kind];
  if (shape && !shape.accepts(value)) {
    throw new TypeError(shape.message);
  }
  return value;
}
