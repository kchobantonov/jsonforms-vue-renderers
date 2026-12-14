import type { JsonFormsUISchemaRegistryEntry, JsonSchema, UISchemaElement } from '@jsonforms/core';
import type { DemoEditorKind } from './editorValue';

const parts = ['schema', 'uischema', 'uischemas', 'data', 'config', 'i18n'] as const;

interface EmbeddedFormDocument {
  schema?: JsonSchema;
  uischema?: UISchemaElement;
  uischemas?: JsonFormsUISchemaRegistryEntry[];
  data?: unknown;
  config?: Record<string, unknown>;
  i18n?: Record<string, unknown>;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export function parseEmbeddedFormDocument(text: string): EmbeddedFormDocument {
  const form: unknown = JSON.parse(text);
  if (!isObject(form) || !parts.some((part) => Object.prototype.hasOwnProperty.call(form, part))) {
    throw new Error('Choose a .form.json file with at least one embedded form part.');
  }
  if (
    Object.prototype.hasOwnProperty.call(form, 'resources') ||
    Object.prototype.hasOwnProperty.call(form, 'translations')
  ) {
    throw new Error('Embed form parts in the file and use i18n for translations.');
  }
  for (const part of ['config', 'i18n'] as const) {
    if (form[part] !== undefined && !isObject(form[part])) {
      throw new Error(`The ${part} part must be an object.`);
    }
  }
  if (form.schema !== undefined && !isObject(form.schema) && typeof form.schema !== 'boolean') {
    throw new Error('The schema part must be a JSON Schema.');
  }
  if (
    form.uischema !== undefined &&
    (!isObject(form.uischema) || typeof form.uischema.type !== 'string')
  ) {
    throw new Error('The uischema part must be a UI schema with a type.');
  }
  if (
    form.uischemas !== undefined &&
    (!Array.isArray(form.uischemas) ||
      form.uischemas.some(
        (entry) =>
          !isObject(entry) ||
          !isObject(entry.uischema) ||
          typeof entry.uischema.type !== 'string' ||
          typeof entry.uischema.name !== 'string' ||
          entry.tester != null,
      ))
  ) {
    throw new Error('Imported UI schema entries must have a name and omit executable testers.');
  }
  const extension = isObject(form.config) ? form.config.jsonformsExtended : undefined;
  const security = isObject(extension) ? extension.security : undefined;
  if (isObject(security) && security.allowScriptEvaluation === true) {
    throw new Error('Imported forms cannot enable script evaluation.');
  }
  return Object.fromEntries(
    parts
      .filter((part) => Object.prototype.hasOwnProperty.call(form, part))
      .map((part) => [part, form[part]]),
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
