import {
  Generate,
  Resolve,
  findMatchingUISchema,
  isControl,
  toDataPathSegments,
  type ControlElement,
  type JsonFormsUISchemaRegistryEntry,
  type JsonSchema,
  type JsonSchema7,
  type Translator,
  type UISchemaElement,
} from '@jsonforms/core';

export function tupleDetails(
  schema: JsonSchema,
  root: JsonSchema,
  path: string,
  authored: ControlElement,
  registry: JsonFormsUISchemaRegistryEntry[],
) {
  const match = requestsGeneration(authored.options?.detail)
    ? undefined
    : findMatchingUISchema(registry)(schema, '#', path);
  const registered = match && isControl(match) ? match : undefined;
  const options = { ...registered?.options, ...authored.options };
  const presentation = {
    ...registered,
    ...authored,
    label: authored.label ?? registered?.label,
    i18n: authored.i18n ?? registered?.i18n,
    options,
  };
  const selected = detailElement(options.detail) ?? (registered ? undefined : match);
  const generate = requestsGeneration(options.detail);
  const cycle = !generate && selfDelegates(schema, selected, registered);
  const layout =
    !generate && !cycle && selected
      ? selected
      : Generate.uiSchema(schema, 'VerticalLayout', '#', root);
  return { presentation, layout, cycle };
}

function requestsGeneration(detail: unknown) {
  return typeof detail === 'string' && detail.toUpperCase() === 'GENERATE';
}

function detailElement(detail: unknown): UISchemaElement | undefined {
  if (
    typeof detail === 'object' &&
    detail !== null &&
    'type' in detail &&
    typeof detail.type === 'string'
  ) {
    return detail as UISchemaElement;
  }
}

function selfDelegates(
  schema: JsonSchema,
  selected?: UISchemaElement,
  registered?: ControlElement,
) {
  if (!selected) return registered?.scope === '#';
  return schema.type === 'object' && isControl(selected) && selected.scope === '#';
}

export function tupleValueSummary(
  value: unknown,
  summary: unknown,
  text: Translator,
  objectTitle?: string,
): string {
  if (value == null) return text('composite.summary.unset', 'Not set');
  const scope =
    summary && typeof summary === 'object' && 'scope' in summary ? summary.scope : undefined;
  const segments = typeof scope === 'string' ? toDataPathSegments(scope) : undefined;
  if (Array.isArray(value)) return arrayValueSummary(value, segments, text);
  const preview = segments?.reduce(ownValue, value);
  if (isPreview(preview)) return String(preview);
  if (objectTitle !== undefined) return objectTitle;
  return text('composite.summary.details', 'View details');
}

function arrayValueSummary(
  value: unknown[],
  segments: string[] | undefined,
  text: Translator,
): string {
  const preview = segments
    ? value
        .map((element) => segments.reduce(ownValue, element))
        .filter(isPreview)
        .slice(0, 2)
    : [];
  if (preview.length) {
    const count = value.length - preview.length;
    const remaining = count
      ? text('composite.summary.more', `(+${count} more)`, { count }).replace(
          '{count}',
          String(count),
        )
      : '';
    return [preview.join(', '), remaining].filter(Boolean).join(' ');
  }
  const count = value.length;
  const suffix = count === 1 ? 'item' : 'items';
  return text(`composite.summary.${suffix}`, `${count} ${suffix}`, { count }).replace(
    '{count}',
    String(count),
  );
}

function ownValue(value: unknown, key: string): unknown {
  return value && typeof value === 'object' && Object.prototype.hasOwnProperty.call(value, key)
    ? (value as Record<string, unknown>)[key]
    : undefined;
}

function isPreview(value: unknown): value is string | number | boolean {
  return (
    (typeof value === 'string' && value.trim().length > 0) ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  );
}

export function permitsEmptyTupleValue(
  schema: JsonSchema,
  root: JsonSchema,
  seen = new Set<JsonSchema>(),
): boolean {
  if (seen.has(schema)) return true;
  seen.add(schema);
  const target = schema.$ref && Resolve.schema(root, schema.$ref, root);
  if (target && !permitsEmptyTupleValue(target, root, seen)) return false;
  if (schema.allOf?.some((child) => !permitsEmptyTupleValue(child, root, seen))) return false;
  const arraySchema = schema as JsonSchema7 & { minContains?: number };
  const minContains = arraySchema.minContains ?? 1;
  return !(
    schema.required?.length ||
    schema.minProperties ||
    schema.minItems ||
    (arraySchema.contains && minContains > 0)
  );
}
