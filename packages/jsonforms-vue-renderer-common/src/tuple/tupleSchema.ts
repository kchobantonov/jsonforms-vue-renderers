import {
  convertDateToString,
  Resolve,
  extractDefaults,
  isControl,
  type JsonSchema,
  type RankedTester,
  type Translator,
} from '@jsonforms/core';
import cloneDeep from 'lodash/cloneDeep';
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
  return additionalPropertyEditorSchema(actual, actual.title ?? position);
}

export function tupleEmptyValue(schema: TupleValueSchema): unknown {
  if (typeof schema !== 'object') return;
  if (schema.type === 'string') return '';
  if (schema.type === 'array') return [];
  if (schema.type === 'object') return {};
  if (schema.type === 'null' || (Array.isArray(schema.type) && schema.type.includes('null')))
    return null;
}

export function tupleInitialValue(schema: TupleValueSchema, root: JsonSchema): unknown {
  const actual = resolveTupleValue(schema, root);
  if (typeof actual !== 'object') return;
  if (actual.default !== undefined) return cloneDeep(actual.default);
  const { format } = actual;
  if (
    actual.type === 'string' &&
    (format === 'date' || format === 'time' || format === 'date-time')
  ) {
    return convertDateToString(new Date(), format);
  }
  if (actual.type === 'integer' || actual.type === 'number') return 0;
  if (actual.type === 'boolean') return false;
  if (actual.type === 'object') return extractDefaults(actual, root) ?? {};
  // A type choice cannot be inferred for a multi-type gap.
  return Array.isArray(actual.type) ? undefined : tupleEmptyValue(actual);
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

export function tuplePositionLabel(index: number, translate: Translator) {
  const position = index + 1;
  return translate('tuple.position', `Item ${position}`, { position }).replace(
    '{position}',
    String(position),
  );
}
