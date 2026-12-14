import { Resolve, type JsonSchema, type JsonSchema7 } from '@jsonforms/core';
import type { Ajv } from 'ajv';
import isEqual from 'lodash/isEqual';
import { isolateValueSchema } from './isolatedSchema';

export const ownsProperty = (data: object, name: string) =>
  Object.prototype.hasOwnProperty.call(data, name);

export function objectProperties(data: unknown): Record<string, unknown> {
  return data && typeof data === 'object' && !Array.isArray(data)
    ? (data as Record<string, unknown>)
    : {};
}

export function requiresLiteralEditor(name: string) {
  return (
    name === '' ||
    name.includes('.') ||
    ownsProperty(Object.prototype, name) ||
    name === 'prototype'
  );
}

function matchingPropertyPatterns(schema: JsonSchema, name: string) {
  return Object.entries(schema.patternProperties ?? {})
    .sort(([first], [second]) => first.localeCompare(second))
    .filter(([pattern]) => new RegExp(pattern).test(name))
    .map(([, constraint]) => constraint);
}

export function dynamicPropertyKeys(
  schema: JsonSchema,
  data: unknown,
  reserved?: ReadonlySet<string>,
) {
  const declared = schema.properties ?? {};
  return Object.keys(objectProperties(data)).filter(
    (name) => !ownsProperty(declared, name) && !reserved?.has(name),
  );
}

export function showAdditionalPropertyEditor(
  schema: JsonSchema,
  data: unknown,
  allowWhenMissing: unknown,
  reserved?: ReadonlySet<string>,
) {
  return (
    schema.additionalProperties === true ||
    typeof schema.additionalProperties === 'object' ||
    Object.keys(schema.patternProperties ?? {}).length > 0 ||
    (allowWhenMissing === true && schema.additionalProperties === undefined) ||
    (schema.additionalProperties === false &&
      dynamicPropertyKeys(schema, data, reserved).length > 0)
  );
}

const invalidNameMessage = 'This property name is not permitted here.';

export function createPropertyNameValidator(schema: JsonSchema, rootSchema: JsonSchema, ajv: Ajv) {
  const constraint = (schema as JsonSchema7).propertyNames;
  const validate =
    typeof constraint === 'object'
      ? ajv.compile(isolateValueSchema(constraint, rootSchema))
      : undefined;
  return (name: string) => {
    if ((constraint as unknown) === false) return invalidNameMessage;
    if (validate && !validate(name)) return validate.errors?.[0]?.message ?? invalidNameMessage;
  };
}

type TranslateName = (key: string, fallback: string, values?: { name: string }) => string;

export function additionalPropertyNameError(
  name: string,
  schema: JsonSchema,
  data: object,
  allowEmptyNames: boolean,
  validate: ReturnType<typeof createPropertyNameValidator>,
  translate: TranslateName = (_key, fallback) => fallback,
  reserved?: ReadonlySet<string>,
) {
  if (!allowEmptyNames && name.trim().length === 0) {
    return translate('additionalProperties.nameRequired', 'Enter a property name.');
  }
  if (
    ownsProperty(schema.properties ?? {}, name) ||
    ownsProperty(data, name) ||
    reserved?.has(name)
  ) {
    return translate('additionalProperties.nameTaken', 'This property name is already defined.', {
      name,
    });
  }
  const invalid = validate(name);
  const allowed =
    schema.additionalProperties !== false || matchingPropertyPatterns(schema, name).length > 0;
  if (invalid || !allowed) {
    return translate('additionalProperties.nameInvalid', invalid ?? invalidNameMessage, { name });
  }
  return '';
}

/** Describe a dynamic value without changing the containing object's validation schema. */
export function additionalPropertySchema(
  schema: JsonSchema,
  rootSchema: JsonSchema,
  name: string,
): JsonSchema {
  return intersectValueSchemas(propertyValueConstraints(schema, name), rootSchema);
}

/** A branch's catch-all applies only when that same branch has no matching declaration. */
export function propertyValueConstraints(
  schema: JsonSchema,
  name: string,
): (JsonSchema | boolean)[] {
  const matches: (JsonSchema | boolean)[] = matchingPropertyPatterns(schema, name);
  const properties = schema.properties ?? {};
  if (ownsProperty(properties, name)) matches.unshift(properties[name]);
  if (matches.length || schema.additionalProperties === undefined) return matches;
  return [schema.additionalProperties];
}

export function intersectValueSchemas(
  definitions: readonly (JsonSchema | boolean)[],
  rootSchema: JsonSchema,
): JsonSchema {
  const resolved = definitions
    .map((definition) => resolveValueSchema(definition, rootSchema))
    .filter((schema) => Object.keys(schema).length > 0);
  if (!resolved.length) return {};
  if (resolved.length === 1) return resolved[0];
  return projectScalars(resolved) ?? { allOf: resolved as JsonSchema7[] };
}

function resolveValueSchema(
  schema: JsonSchema | boolean,
  rootSchema: JsonSchema,
  visited = new Set<JsonSchema>(),
): JsonSchema {
  if (schema === true) return {};
  if (schema === false) return { not: {} };
  if (!schema.$ref || visited.has(schema) || Object.keys(schema).length !== 1) return schema;
  const target = Resolve.schema(rootSchema, schema.$ref, rootSchema);
  return target === undefined
    ? schema
    : resolveValueSchema(target, rootSchema, visited.add(schema));
}

const scalarKinds = ['string', 'number', 'integer', 'boolean', 'null'];
const minimums = new Set(['minimum', 'exclusiveMinimum', 'minLength']);
const maximums = new Set(['maximum', 'exclusiveMaximum', 'maxLength']);
const scalarKeywords = new Set([
  ...minimums,
  ...maximums,
  'type',
  'multipleOf',
  'pattern',
  'format',
  'enum',
  'const',
  'title',
  'description',
  'default',
  'readOnly',
  'writeOnly',
  'i18n',
]);

function projectScalars(schemas: JsonSchema[]): JsonSchema | undefined {
  const merged: Record<string, unknown> = {};
  for (const [keyword, value] of schemas.flatMap((schema) => Object.entries(schema))) {
    if (!scalarKeywords.has(keyword)) return;
    if (keyword.startsWith('exclusive') && typeof value === 'boolean') return;
    const previous = merged[keyword];
    const intersection = intersectKeyword(keyword, previous, value);
    if (intersection === undefined) return;
    merged[keyword] = intersection;
  }
  if (!scalarKinds.includes(String(merged.type))) return;
  return merged as JsonSchema;
}

function intersectKeyword(keyword: string, previous: unknown, value: unknown) {
  if (previous === undefined || isEqual(previous, value)) return value;
  if (typeof previous === 'number' && typeof value === 'number') {
    if (minimums.has(keyword)) return Math.max(previous, value);
    if (maximums.has(keyword)) return Math.min(previous, value);
  }
  if (
    keyword === 'type' &&
    [previous, value].every((type) => type === 'integer' || type === 'number')
  ) {
    return 'integer';
  }
  if (keyword === 'readOnly' || keyword === 'writeOnly') return previous || value;
}

export function propertyValueReadonly(schema: JsonSchema): boolean {
  return (
    (schema as JsonSchema7).readOnly === true ||
    (schema.allOf?.some(propertyValueReadonly) ?? false)
  );
}

const jsonTypes = ['array', 'boolean', 'integer', 'null', 'number', 'object', 'string'];

export function additionalPropertyEditorSchema(schema: JsonSchema, name: string): JsonSchema {
  const label = name || undefined;
  // An unconstrained value gets the normal mixed editor. Preserve conjunctions
  // so their component can show each branch when no safe projection exists.
  if (!schema.type && !schema.allOf && !schema.anyOf && !schema.oneOf && !schema.$ref) {
    return { ...schema, type: jsonTypes as JsonSchema7['type'], title: label };
  }
  return { ...schema, title: label };
}
