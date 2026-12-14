import {
  createCleanLabel,
  getI18nKey,
  isControl,
  Resolve,
  toDataPathSegments,
  type JsonSchema,
  type ControlElement,
  type Translator,
  type UISchemaElement,
} from '@jsonforms/core';

function preview(data: unknown, segments: string[]): string | undefined {
  for (const key of segments) {
    if (!data || typeof data !== 'object' || !Object.prototype.hasOwnProperty.call(data, key))
      return;
    data = (data as Record<string, unknown>)[key];
  }
  if (typeof data === 'boolean' || typeof data === 'number') return String(data);
  if (typeof data === 'string' && data.trim()) return data;
}

function arraySummary(data: unknown[], segments: string[] | undefined, t: Translator) {
  const values: string[] = [];
  if (segments) {
    for (const item of data) {
      const text = preview(item, segments);
      if (text !== undefined) values.push(text);
      if (values.length === 2) break;
    }
  }
  if (values.length) {
    const count = data.length - values.length;
    const more = count ? t('composite.summary.more', `(+${count} more)`, { count }) : '';
    return {
      text: [values.join(', '), more.replace('{count}', String(count))].filter(Boolean).join(' '),
      generated: false,
    };
  }
  const count = data.length;
  const unit = count === 1 ? 'item' : 'items';
  return {
    text: t(`composite.summary.${unit}`, `${count} ${unit}`, { count }).replace(
      '{count}',
      String(count),
    ),
    generated: true,
  };
}

const generated = (text: string) => ({ text, generated: true });

function objectSummary(
  data: object,
  control: ControlElement | undefined,
  segments: string[] | undefined,
  schema: JsonSchema,
  root: JsonSchema,
  t: Translator,
) {
  if (!control || !segments?.length)
    return generated(schema.title ?? t('composite.summary.details', 'Details'));
  const value = preview(data, segments);
  if (value !== undefined) return { text: value, generated: false };
  const field = Resolve.schema(schema, control.scope, root);
  const fallback =
    typeof control.label === 'string'
      ? control.label
      : (field?.title ?? createCleanLabel(segments[segments.length - 1]));
  const label = t(getI18nKey(field, control, segments.join('.'), 'label'), fallback);
  return generated(
    t('composite.summary.unspecified', `${label} not specified`, { label }).replace(
      '{label}',
      label,
    ),
  );
}

export function compositeSummary(
  data: unknown,
  summary: UISchemaElement | undefined,
  schema: JsonSchema,
  root: JsonSchema,
  t: Translator,
) {
  const control = summary && isControl(summary) ? summary : undefined;
  const segments = control && toDataPathSegments(control.scope);
  if (data == null) return generated(t('composite.summary.unset', 'Not set'));
  if (Array.isArray(data)) return arraySummary(data, segments, t);
  if (typeof data !== 'object') return { text: String(data), generated: false };
  if (!Object.keys(data).length)
    return generated(t('composite.summary.emptyObject', 'Empty object'));
  return objectSummary(data, control, segments, schema, root, t);
}
