import {
  and,
  createDefaultValue,
  findUISchema,
  isEnumControl,
  isOneOfControl,
  optionIs,
  or,
  rankWith,
  Resolve,
  type ControlElement,
  type JsonFormsUISchemaRegistryEntry,
  type JsonSchema,
  type UISchemaElement,
} from '@jsonforms/core';
import cloneDeep from 'lodash/cloneDeep';
import isEqual from 'lodash/isEqual';
import isPlainObject from 'lodash/isPlainObject';
import { presentationWarning, type UIDiagnostic } from '../validation/uiDiagnostics';

export const choiceCardsTester = rankWith(
  21,
  and(optionIs('format', 'cards'), or(isEnumControl, isOneOfControl)),
);

export interface ChoiceCard {
  id: string;
  active: boolean;
  disabled: boolean;
  labelId: string;
  label: string;
  presentation?: UISchemaElement;
  classes: Record<string, boolean>;
}

type AuthoredChoice = {
  value?: unknown;
  branch?: number;
  label?: string;
  i18n?: string;
  disabled?: boolean;
  content?: UISchemaElement;
  selectedContent?: UISchemaElement;
  detail?: string | UISchemaElement;
};

function authoredIndex(entry: AuthoredChoice, branches: JsonSchema[], values: unknown[]) {
  if (!entry || typeof entry !== 'object') return -1;
  const hasValue = Object.prototype.hasOwnProperty.call(entry, 'value');
  const hasBranch = Object.prototype.hasOwnProperty.call(entry, 'branch');
  if (branches.length) {
    const branch = entry.branch;
    return hasBranch &&
      !hasValue &&
      typeof branch === 'number' &&
      Number.isInteger(branch) &&
      branch >= 0 &&
      branch < branches.length
      ? branch
      : -1;
  }
  return hasValue && !hasBranch ? values.findIndex((value) => isEqual(value, entry.value)) : -1;
}

function resolveAuthoredChoices(entries: unknown, branches: JsonSchema[], values: unknown[]) {
  const authored = new Map<number, AuthoredChoice>();
  const diagnostics: UIDiagnostic[] = [];
  if (!Array.isArray(entries)) return { authored, diagnostics };
  for (const entry of entries) {
    const index = authoredIndex(entry, branches, values);
    if (index < 0)
      diagnostics.push(
        presentationWarning('choice.invalidIdentifier', 'A card identifies an unavailable choice.'),
      );
    else if (authored.has(index))
      diagnostics.push(
        presentationWarning(
          'choice.duplicateIdentifier',
          'Several cards identify the same choice.',
        ),
      );
    else authored.set(index, entry);
  }
  return { authored, diagnostics };
}

export function resolveCardChoices(
  schema: JsonSchema,
  control: ControlElement,
  root: JsonSchema,
  path: string,
  registry: JsonFormsUISchemaRegistryEntry[],
) {
  const candidates = (schema.oneOf ?? []).map((branch) =>
    branch.$ref ? (Resolve.schema(root, branch.$ref, root) ?? branch) : branch,
  );
  const constants = candidates.every((branch) =>
    Object.prototype.hasOwnProperty.call(branch, 'const'),
  );
  const values = schema.enum ?? (constants ? candidates.map((branch) => branch.const) : []);
  const branches = schema.enum || constants ? [] : candidates;
  const { authored, diagnostics } = resolveAuthoredChoices(
    control.options?.choices,
    branches,
    values,
  );
  const labels = schema.enum
    ? schema.enum.map(cardValueText)
    : candidates.map(
        (branch, index) =>
          branch.title ??
          schema.oneOf?.[index]?.title ??
          (constants ? cardValueText(values[index]) : `Option ${index + 1}`),
      );
  const choices = labels.map((fallback, index) => {
    const branch = branches[index];
    const entry = authored.get(index);
    return {
      label: entry?.label ?? fallback,
      i18n: entry?.i18n,
      disabled: entry?.disabled === true,
      content: cardPresentation(entry?.content ?? entry?.selectedContent),
      selectedContent: cardPresentation(entry?.selectedContent ?? entry?.content),
      detail: branch && {
        schema: branch,
        uischema: findUISchema(
          registry,
          branch,
          control.scope,
          path,
          'VerticalLayout',
          {
            ...control,
            options: { ...control.options, detail: entry?.detail ?? control.options?.detail },
          },
          root,
        ),
      },
    };
  });
  return { branches, choices, values, diagnostics };
}

export function cardValueText(value: unknown): string {
  return typeof value === 'string' ? value : (JSON.stringify(value) ?? String(value));
}

function cardPresentation(
  node: unknown,
  ancestors = new Set<unknown>(),
): UISchemaElement | undefined {
  if (!node || typeof node !== 'object' || ancestors.has(node)) return undefined;
  const item = node as UISchemaElement & { elements?: unknown[] };
  if (item.type === 'Label' && item.options?.interpolate !== true) return item;
  if (item.type === 'ImageView') return item;
  if (item.type !== 'VerticalLayout' && item.type !== 'HorizontalLayout') return undefined;
  if (!Array.isArray(item.elements)) return undefined;
  const path = new Set(ancestors).add(node);
  return item.elements.every((child) => cardPresentation(child, path)) ? item : undefined;
}

function discriminatorValues(key: string, branches: JsonSchema[]) {
  if (branches.length < 2) return undefined;
  const fields = branches.map((branch) => branch.properties?.[key]);
  if (
    !fields.every(
      (field) =>
        field &&
        Object.prototype.hasOwnProperty.call(field, 'const') &&
        (field.const === null || ['string', 'number', 'boolean'].includes(typeof field.const)),
    )
  )
    return undefined;
  const values = fields.map((field) => field?.const);
  return new Set(values).size === branches.length ? values : undefined;
}

export function cardDiscriminatorIndex(branches: JsonSchema[], data: unknown) {
  if (!isPlainObject(data)) return -1;
  for (const [key, value] of Object.entries(data as object)) {
    const index = discriminatorValues(key, branches)?.findIndex((choice) => isEqual(choice, value));
    if (index !== undefined && index >= 0) return index;
  }
  return -1;
}

export function createBranchDefault(schema: JsonSchema, root: JsonSchema) {
  const value = createDefaultValue(schema, root);
  if (!isPlainObject(value)) return value;
  const constants = (schema.required ?? []).flatMap((name) => {
    const field = schema.properties?.[name];
    return field?.const === undefined ? [] : [[name, cloneDeep(field.const)]];
  });
  return constants.length ? { ...value, ...Object.fromEntries(constants) } : value;
}

export function cardBranchData(previous: unknown, defaults: unknown, schema: JsonSchema) {
  if (!isPlainObject(previous)) return defaults;
  if (defaults !== undefined && !isPlainObject(defaults)) return defaults;
  const preserved = Object.entries(previous as object).filter(([key]) =>
    Object.prototype.hasOwnProperty.call(schema.properties ?? {}, key),
  );
  return preserved.length
    ? { ...(defaults as object | undefined), ...Object.fromEntries(preserved) }
    : defaults;
}

export function clearedBranchData(
  data: unknown,
  schema: JsonSchema,
  branches: JsonSchema[],
  path: string,
  rootData: unknown,
) {
  const separator = path.lastIndexOf('.');
  const parent = path
    ? Resolve.data(rootData, separator < 0 ? '' : path.slice(0, separator))
    : undefined;
  // An object array item must remain a row when its branch selection is cleared.
  const empty =
    Array.isArray(parent) && branches.every((branch) => branch.type === 'object') ? {} : undefined;
  return cardBranchData(data, empty, schema);
}

export function cardDiscardedData(
  data: unknown,
  schema: JsonSchema,
  branches: JsonSchema[],
  complex = false,
) {
  if (!isPlainObject(data)) return data;
  return Object.fromEntries(
    Object.entries(data as object).filter(([key, value]) => {
      if (Object.prototype.hasOwnProperty.call(schema.properties ?? {}, key)) return false;
      if (!complex) return true;
      return !discriminatorValues(key, branches)?.some((choice) => isEqual(choice, value));
    }),
  );
}
