import { readSegments } from '@chobantonov/jsonforms-vue-renderer-common';
import { NOT_APPLICABLE, type UISchemaElement, type UISchemaTester } from '@jsonforms/core';

export interface UISchemaRegistryMatch {
  rank: number;
  schemaPointer?: string;
  equals?: string | number | boolean | null;
  exists?: boolean;
  schemaPath?: string;
  notSchemaPath?: string;
}

export interface UISchemaRegistrySource {
  uischema: UISchemaElement;
  match?: UISchemaRegistryMatch;
  tester?: UISchemaTester | string;
}

const optionalString = (value: unknown) => value === undefined || typeof value === 'string';
const hasOwn = (value: object, key: string) => Object.prototype.hasOwnProperty.call(value, key);
const optionalPointer = (value: unknown) =>
  value === undefined || (typeof value === 'string' && /^(?:\/(?:[^~]|~[01])*)?$/.test(value));
const isRank = (value: unknown) =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

const matchFields = {
  schemaPointer: optionalPointer,
  equals: (value: unknown) =>
    value === null || ['string', 'number', 'boolean'].includes(typeof value),
  exists: (value: unknown) => value === undefined || typeof value === 'boolean',
  schemaPath: optionalString,
  notSchemaPath: optionalString,
};

export function isUISchemaRegistryMatch(value: unknown): value is UISchemaRegistryMatch {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const fields = value as Record<string, unknown>;
  return (
    isRank(fields.rank) &&
    Object.entries(matchFields).every(([key, valid]) => !hasOwn(fields, key) || valid(fields[key]))
  );
}

export function createUISchemaMatchTester(value: unknown): UISchemaTester | undefined {
  if (!isUISchemaRegistryMatch(value)) return;
  const { rank, schemaPointer, schemaPath, notSchemaPath, exists, equals } = value;
  const segments = schemaPointer
    ? schemaPointer
        .slice(1)
        .split('/')
        .map((key) => key.replace(/~1/g, '/').replace(/~0/g, '~'))
    : [];
  const comparesValue = hasOwn(value, 'equals');
  return (schema, path) => {
    if (schemaPath !== undefined && path !== schemaPath) return NOT_APPLICABLE;
    if (notSchemaPath !== undefined && path === notSchemaPath) return NOT_APPLICABLE;
    const target = readSegments(schema, segments);
    if (exists !== undefined && (target !== undefined) !== exists) return NOT_APPLICABLE;
    if (comparesValue && target !== equals) return NOT_APPLICABLE;
    return rank;
  };
}
