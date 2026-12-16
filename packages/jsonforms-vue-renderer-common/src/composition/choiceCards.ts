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
import type { Ajv } from 'ajv';
import cloneDeep from 'lodash/cloneDeep';
import isEqual from 'lodash/isEqual';
import isPlainObject from 'lodash/isPlainObject';
import { presentationWarning, type UIDiagnostic } from '../validation/uiDiagnostics';
import { referencedRootTester } from './referencedRootTester';
import { resolveBranchReference } from './branchReference';

export const choiceCardsTester = rankWith(
  21,
  referencedRootTester(and(optionIs('format', 'cards'), or(isEnumControl, isOneOfControl))),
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
  if (branches.length)
    return hasBranch && !hasValue ? validBranchIndex(entry.branch, branches.length) : -1;
  return hasValue && !hasBranch ? values.findIndex((value) => isEqual(value, entry.value)) : -1;
}

function validBranchIndex(branch: number | undefined, length: number) {
  if (typeof branch !== 'number' || !Number.isInteger(branch)) return -1;
  return branch >= 0 && branch < length ? branch : -1;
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

function choiceSources(schema: JsonSchema, root: JsonSchema, ajv?: Ajv) {
  if (schema.enum)
    return { branches: [], values: schema.enum, labels: schema.enum.map(cardValueText) };
  const candidates = (schema.oneOf ?? []).map((branch) =>
    resolveBranchReference(branch, root, ajv),
  );
  const constants = candidates.every((branch) =>
    Object.prototype.hasOwnProperty.call(branch, 'const'),
  );
  const values = constants ? candidates.map((branch) => branch.const) : [];
  const labels = candidates.map(
    (branch, index) =>
      branch.title ??
      schema.oneOf?.[index]?.title ??
      (constants ? cardValueText(values[index]) : `Option ${index + 1}`),
  );
  return { branches: constants ? [] : candidates, values, labels };
}

export function resolveCardChoices(
  schema: JsonSchema,
  control: ControlElement,
  root: JsonSchema,
  path: string,
  registry: JsonFormsUISchemaRegistryEntry[],
  ajv?: Ajv,
) {
  const { branches, values, labels } = choiceSources(schema, root, ajv);
  const { authored, diagnostics } = resolveAuthoredChoices(
    control.options?.choices,
    branches,
    values,
  );
  const choices = labels.map((fallback, index) => {
    const branch = branches[index];
    const entry = authored.get(index) ?? {};
    return {
      label: entry.label ?? fallback,
      i18n: entry.i18n,
      disabled: entry.disabled === true,
      ...choicePresentation(entry),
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
            options: { ...control.options, detail: entry.detail ?? control.options?.detail },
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

const presentationLayouts = new Set(['VerticalLayout', 'HorizontalLayout']);

function isCardPresentation(node: unknown, ancestors: WeakSet<object>): node is UISchemaElement {
  if (!node || typeof node !== 'object' || ancestors.has(node)) return false;
  const item = node as UISchemaElement & { elements?: unknown[] };
  if (item.type === 'Label' || item.type === 'ImageView') return true;
  if (!presentationLayouts.has(item.type) || !Array.isArray(item.elements)) return false;
  ancestors.add(node);
  const permitted = item.elements.every((child) => isCardPresentation(child, ancestors));
  ancestors.delete(node);
  return permitted;
}

function cardPresentation(node: unknown) {
  return isCardPresentation(node, new WeakSet()) ? node : undefined;
}

function choicePresentation(entry: AuthoredChoice) {
  const { content, selectedContent } = entry;
  if (content != null && selectedContent != null) {
    return {
      content: cardPresentation(content),
      selectedContent: cardPresentation(selectedContent),
    };
  }
  const presentation = cardPresentation(content ?? selectedContent);
  return { content: presentation, selectedContent: presentation };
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

export function cardDiscriminatorIndex(
  branches: JsonSchema[],
  data: unknown,
  keys?: readonly string[],
) {
  if (!isPlainObject(data)) return -1;
  for (const [key, value] of Object.entries(data as object)) {
    if (keys && !keys.includes(key)) continue;
    const index = discriminatorValues(key, branches)?.findIndex((choice) => isEqual(choice, value));
    if (index !== undefined && index >= 0) return index;
  }
  return -1;
}

export function branchDiscriminatorKeys(branches: JsonSchema[]) {
  return Object.keys(branches[0]?.properties ?? {}).filter((key) =>
    discriminatorValues(key, branches),
  );
}

export function requiredBranchDiscriminatorKeys(branches: JsonSchema[], schema: JsonSchema) {
  return branchDiscriminatorKeys(branches).filter(
    (key) =>
      schema.required?.includes(key) || branches.every((branch) => branch.required?.includes(key)),
  );
}

export function createBranchDefault(
  schema: JsonSchema,
  root: JsonSchema,
  discriminatorKeys: string[] = [],
) {
  const value = createDefaultValue(schema, root);
  if (!isPlainObject(value)) return value;
  const names = new Set([...(schema.required ?? []), ...discriminatorKeys]);
  const constants = [...names].flatMap((name) => {
    const field = schema.properties?.[name];
    return field?.const === undefined ? [] : [[name, cloneDeep(field.const)]];
  });
  return constants.length ? { ...value, ...Object.fromEntries(constants) } : value;
}

export function cardBranchData(
  previous: unknown,
  defaults: unknown,
  schema: JsonSchema,
  discriminatorKeys: string[] = [],
) {
  if (!isPlainObject(previous)) return defaults;
  if (defaults !== undefined && !isPlainObject(defaults)) return defaults;
  const preserved = Object.entries(previous as object).filter(
    ([key]) =>
      Object.prototype.hasOwnProperty.call(schema.properties ?? {}, key) &&
      !discriminatorKeys.includes(key),
  );
  return preserved.length
    ? { ...(defaults as object | undefined), ...Object.fromEntries(preserved) }
    : defaults;
}

export function branchSwitchData(
  previous: unknown,
  schema: JsonSchema,
  root: JsonSchema,
  branches: JsonSchema[],
  index: number,
) {
  const discriminators = branchDiscriminatorKeys(branches);
  const defaults = createBranchDefault(branches[index], root, discriminators);
  return cardBranchData(previous, defaults, schema, discriminators);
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
  return cardBranchData(data, empty, schema, branchDiscriminatorKeys(branches));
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
      const discriminator = discriminatorValues(key, branches);
      if (!discriminator)
        return !Object.prototype.hasOwnProperty.call(schema.properties ?? {}, key);
      return !complex || !discriminator.some((choice) => isEqual(choice, value));
    }),
  );
}
