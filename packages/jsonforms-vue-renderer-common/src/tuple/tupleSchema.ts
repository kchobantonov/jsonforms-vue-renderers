import {
  convertDateToString,
  Resolve,
  isControl,
  type JsonSchema,
  type RankedTester,
  type Translator,
} from '@jsonforms/core';
import cloneDeep from 'lodash/cloneDeep';
import { objectPropertyDefaults } from '../objects/objectPropertyDefaults';
import { additionalPropertyEditorSchema } from '../objects/additionalPropertySchema';

export type TupleValueSchema = JsonSchema | boolean;
type PositionalSchema = JsonSchema & { prefixItems?: TupleValueSchema[] };

export function positionalArrayDefinition(schema: PositionalSchema) {
  if (Array.isArray(schema.prefixItems)) {
    return { prefix: schema.prefixItems, tail: (schema.items ?? true) as TupleValueSchema };
  }
  if (Array.isArray(schema.items)) {
    return {
      prefix: schema.items as TupleValueSchema[],
      tail: (schema.additionalItems ?? true) as TupleValueSchema,
    };
  }
}

export function tupleDefinition(schema: PositionalSchema | undefined, explicit = false) {
  if (schema?.type !== 'array') return;
  const positional = positionalArrayDefinition(schema);
  if (positional) return positional;
  const count = schema.minItems;
  if (
    explicit &&
    count !== undefined &&
    Number.isInteger(count) &&
    count >= 0 &&
    count === schema.maxItems
  ) {
    return {
      prefix: Array.from({ length: count }, () => (schema.items ?? true) as TupleValueSchema),
      tail: false as TupleValueSchema,
    };
  }
}

export const tupleTester: RankedTester = (ui, schema, context) => {
  if (!isControl(ui)) return -1;
  if (ui.options?.variant === 'tuple') return 25;
  return tupleDefinition(Resolve.schema(schema, ui.scope, context.rootSchema)) ? 25 : -1;
};

export function resolveTupleValue(schema: TupleValueSchema, root: JsonSchema): TupleValueSchema {
  return typeof schema === 'object' && schema.$ref
    ? (Resolve.schema(root, schema.$ref, root) ?? schema)
    : schema;
}

export function tupleEditorSchema(schema: TupleValueSchema, position: string): JsonSchema {
  // Forbidden imported values remain inspectable. The parent validator owns the
  // forbidden-tail error and the parent exposes corrective removal.
  const actual = typeof schema === 'object' ? schema : {};
  const type = singleTupleType(actual.type);
  const editor = type === undefined ? actual : { ...actual, type };
  return additionalPropertyEditorSchema(editor, actual.title ?? position);
}

function singleTupleType(type: JsonSchema['type']) {
  return Array.isArray(type) ? (type.length === 1 ? type[0] : undefined) : type;
}

export function tupleEmptyValue(schema: TupleValueSchema): unknown {
  if (typeof schema !== 'object') return;
  const type = singleTupleType(schema.type);
  if (type === 'string') return '';
  if (type === 'array') return [];
  if (type === 'object') return {};
  if (type === 'null' || (Array.isArray(schema.type) && schema.type.includes('null'))) return null;
}

function initialTupleString(format: JsonSchema['format']) {
  switch (format) {
    case 'date':
    case 'time':
    case 'date-time':
      return convertDateToString(new Date(), format);
    default:
      return '';
  }
}

export function tupleInitialValue(schema: TupleValueSchema, root: JsonSchema): unknown {
  return initialTupleValue(resolveTupleValue(schema, root), root);
}

function initialTupleValue(actual: TupleValueSchema, root: JsonSchema): unknown {
  if (typeof actual !== 'object') return;
  if (actual.default !== undefined) return cloneDeep(actual.default);
  const type = singleTupleType(actual.type);
  switch (type) {
    case 'string':
      return initialTupleString(actual.format);
    case 'integer':
    case 'number':
      return 0;
    case 'boolean':
      return false;
    case 'object':
      return objectPropertyDefaults(actual, root);
    default:
      // A type choice cannot be inferred for a multi-type gap.
      return type === undefined ? undefined : tupleEmptyValue(actual);
  }
}

export function fillTuplePrefix(
  data: readonly unknown[],
  index: number,
  prefix: readonly TupleValueSchema[],
  root: JsonSchema,
) {
  const next = data.slice();
  for (let position = 0; position < index; position += 1) {
    if (next[position] !== undefined) continue;
    const value = tupleInitialValue(prefix[position] ?? true, root);
    if (value === undefined) return { missing: position + 1 } as const;
    next[position] = value;
  }
  return { next } as const;
}

export function prepareTupleAppend(
  data: readonly unknown[],
  prefix: readonly TupleValueSchema[],
  tail: TupleValueSchema,
  root: JsonSchema,
) {
  const filled = fillTuplePrefix(data, prefix.length, prefix, root);
  if (!filled.next) return { kind: 'missing-prefix', position: filled.missing } as const;

  const actual = resolveTupleValue(tail, root);
  const initial = initialTupleValue(actual, root);
  const unconstrained =
    actual === true || (typeof actual === 'object' && !Object.keys(actual).length);
  if (initial === undefined && !unconstrained) return { kind: 'missing-initial-type' } as const;

  filled.next.push(initial === undefined ? '' : initial);
  return { kind: 'ready', next: filled.next } as const;
}

export function tuplePositionLabel(index: number, translate: Translator) {
  const position = index + 1;
  return translate('tuple.position', `Item ${position}`, { position }).replace(
    '{position}',
    String(position),
  );
}
