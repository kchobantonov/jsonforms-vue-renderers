import { Resolve, type JsonSchema, type JsonSchema7 } from '@jsonforms/core';
import type { Ajv, ErrorObject } from 'ajv';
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

function matchesPropertyPattern(pattern: string, name: string, validator?: Ajv) {
  const flags = validator?.opts.unicodeRegExp === false ? '' : 'u';
  const compile = validator?.opts.code.regExp ?? RegExp;
  return compile(pattern, flags).test(name);
}

function matchingPropertyPatterns(schema: JsonSchema, name: string, validator?: Ajv) {
  return Object.entries(schema.patternProperties ?? {})
    .filter(([pattern]) => matchesPropertyPattern(pattern, name, validator))
    .sort(([first], [second]) => first.localeCompare(second))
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

export function createPropertyNameValidator(
  schema: JsonSchema,
  rootSchema: JsonSchema,
  ajv: Ajv,
  format: (errors: ErrorObject[]) => string | undefined = (errors) => errors[0]?.message,
) {
  const constraint = (schema as JsonSchema7).propertyNames;
  const validate =
    typeof constraint === 'object'
      ? ajv.compile(isolateValueSchema(constraint, rootSchema))
      : undefined;
  return (name: string) => {
    if ((constraint as unknown) === false) return invalidNameMessage;
    if (validate && !validate(name)) return format(validate.errors ?? []) || invalidNameMessage;
  };
}

type TranslateName = (key: string, fallback: string, values?: { name: string }) => string;

function nameFeedback(
  translate: TranslateName,
  key: string,
  fallback: string,
  values?: { name: string },
) {
  return translate(key, fallback, values) || fallback;
}

function nameTaken(schema: JsonSchema, data: object, name: string, reserved?: ReadonlySet<string>) {
  return (
    ownsProperty(schema.properties ?? {}, name) || ownsProperty(data, name) || reserved?.has(name)
  );
}

function patternAdmissionError(schema: JsonSchema, name: string, validator?: Ajv) {
  if (schema.additionalProperties !== false) return;
  const patterns = Object.keys(schema.patternProperties ?? {});
  if (!patterns.some((pattern) => matchesPropertyPattern(pattern, name, validator))) {
    return invalidNameMessage;
  }
}

export function additionalPropertyNameError(
  name: string,
  schema: JsonSchema,
  data: object,
  allowEmptyNames: boolean,
  validate: ReturnType<typeof createPropertyNameValidator>,
  translate: TranslateName = (_key, fallback) => fallback,
  reserved?: ReadonlySet<string>,
  previous?: string,
  validator?: Ajv,
) {
  if (name !== previous) {
    if (!allowEmptyNames && name.trim().length === 0) {
      return nameFeedback(translate, 'additionalProperties.nameRequired', 'Enter a property name.');
    }
    if (nameTaken(schema, data, name, reserved)) {
      return nameFeedback(
        translate,
        'additionalProperties.nameTaken',
        'This property name is already defined.',
        { name },
      );
    }
  }
  const invalid = validate(name) || patternAdmissionError(schema, name, validator);
  return invalid
    ? nameFeedback(translate, 'additionalProperties.nameInvalid', invalid, { name })
    : '';
}

/** Describe a dynamic value without changing the containing object's validation schema. */
export function additionalPropertySchema(
  schema: JsonSchema,
  rootSchema: JsonSchema,
  name: string,
  validator?: Ajv,
): JsonSchema {
  return intersectValueSchemas(propertyValueConstraints(schema, name, validator), rootSchema);
}

/** A branch's catch-all applies only when that same branch has no matching declaration. */
export function propertyValueConstraints(
  schema: JsonSchema,
  name: string,
  validator?: Ajv,
): (JsonSchema | boolean)[] {
  const matches: (JsonSchema | boolean)[] = matchingPropertyPatterns(schema, name, validator);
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
const numericKinds = new Set<unknown>(['number', 'integer']);
const scalarPermissions = new Set(['readOnly', 'writeOnly']);
const intersectBounds = new Map([
  ['minimum', Math.max],
  ['exclusiveMinimum', Math.max],
  ['minLength', Math.max],
  ['maximum', Math.min],
  ['exclusiveMaximum', Math.min],
  ['maxLength', Math.min],
]);
const scalarKeywords = new Set([
  ...intersectBounds.keys(),
  'type',
  'multipleOf',
  'pattern',
  'format',
  'enum',
  'const',
  'title',
  'description',
  'default',
  ...scalarPermissions,
  'i18n',
]);

function projectScalars(schemas: JsonSchema[]): JsonSchema | undefined {
  const merged: Record<string, unknown> = {};
  for (const [keyword, value] of schemas.flatMap((schema) => Object.entries(schema))) {
    if (!scalarKeywords.has(keyword)) return;
    if (keyword.startsWith('exclusive') && typeof value === 'boolean') return;
    const previous = merged[keyword];
    const intersection =
      previous === undefined ? value : intersectKeyword(keyword, previous, value);
    if (intersection === undefined) return;
    merged[keyword] = intersection;
  }
  if (!scalarKinds.includes(String(merged.type))) return;
  return merged as JsonSchema;
}

function intersectKeyword(keyword: string, previous: unknown, value: unknown) {
  if (isEqual(previous, value)) return value;
  const intersect = intersectBounds.get(keyword);
  if (intersect && typeof previous === 'number' && typeof value === 'number')
    return intersect(previous, value);
  if (keyword === 'type' && [previous, value].every((type) => numericKinds.has(type))) {
    return 'integer';
  }
  if (scalarPermissions.has(keyword)) return previous || value;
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
