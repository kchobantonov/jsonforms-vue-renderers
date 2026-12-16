import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import {
  isUISchemaRegistryMatch,
  type UISchemaRegistrySource,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { isDemoJsonSchema, isDemoUiSchema, type DemoEditorKind } from './editorValue';

const parts = ['schema', 'uischema', 'uischemas', 'data', 'config', 'i18n'] as const;

interface EmbeddedFormDocument {
  schema?: JsonSchema;
  uischema?: UISchemaElement;
  uischemas?: UISchemaRegistrySource[];
  data?: unknown;
  config?: Record<string, unknown>;
  i18n?: Record<string, unknown>;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const hasOwn = (value: object, key: string) => Object.prototype.hasOwnProperty.call(value, key);

function isImportableRegistryEntry(value: unknown) {
  return (
    isObject(value) &&
    isDemoUiSchema(value.uischema) &&
    value.tester == null &&
    (value.match === undefined
      ? typeof value.uischema.name === 'string'
      : isUISchemaRegistryMatch(value.match))
  );
}

function validateRegistry(value: unknown) {
  if (!Array.isArray(value) || !value.every(isImportableRegistryEntry)) {
    throw new Error(
      'Imported UI schema entries must have a name or a valid match and omit executable testers.',
    );
  }
}

function validateConfig(value: unknown) {
  if (!isObject(value)) throw new Error('The config part must be an object.');
  const extension = value.jsonformsExtended;
  const security = isObject(extension) ? extension.security : undefined;
  if (isObject(security) && security.allowScriptEvaluation === true) {
    throw new Error('Imported forms cannot enable script evaluation.');
  }
}

const validateParts: Partial<Record<DemoEditorKind, (value: unknown) => void>> = {
  schema(value) {
    if (!isDemoJsonSchema(value)) {
      throw new Error('The schema part must be a JSON Schema.');
    }
  },
  uischema(value) {
    if (!isDemoUiSchema(value))
      throw new Error('The uischema part must be a UI schema with a type.');
  },
  uischemas: validateRegistry,
  config: validateConfig,
  i18n(value) {
    if (!isObject(value)) throw new Error('The i18n part must be an object.');
  },
};

export function parseEmbeddedFormDocument(text: string): EmbeddedFormDocument {
  const form: unknown = JSON.parse(text);
  if (!isObject(form) || !parts.some((part) => hasOwn(form, part))) {
    throw new Error('Choose a .form.json file with at least one embedded form part.');
  }
  if (hasOwn(form, 'resources') || hasOwn(form, 'translations')) {
    throw new Error('Embed form parts in the file and use i18n for translations.');
  }
  return Object.fromEntries(
    parts
      .filter((part) => hasOwn(form, part))
      .map((part) => {
        const value = form[part];
        validateParts[part]?.(value);
        return [part, value];
      }),
  );
}

export function serializeEmbeddedFormDocument(read: (part: DemoEditorKind) => string | undefined) {
  const form: Record<string, unknown> = {};
  for (const part of parts) {
    const text = read(part)?.trim();
    if (!text) continue;
    try {
      form[part] = JSON.parse(text);
    } catch {
      throw new Error(`Fix the JSON in the ${part} tab before exporting.`);
    }
  }
  return JSON.stringify(form, null, 2) + '\n';
}

export function downloadEmbeddedFormDocument(
  name: string,
  read: (part: DemoEditorKind) => string | undefined,
) {
  const text = serializeEmbeddedFormDocument(read);
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${name}.form.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
