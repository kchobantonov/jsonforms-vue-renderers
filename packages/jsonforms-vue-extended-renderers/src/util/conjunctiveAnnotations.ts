import type { JsonSchema } from '@jsonforms/core';

export const presentationAnnotationKeys = [
  'title',
  'description',
  'default',
  'examples',
  'i18n',
  'readOnly',
  'writeOnly',
  'deprecated',
  '$comment',
] as const;

type AnnotationKey = (typeof presentationAnnotationKeys)[number];
type Annotations = Partial<Record<AnnotationKey, unknown>>;

export function conjunctiveAnnotations(schemas: readonly JsonSchema[]): Annotations {
  const sources = schemas as readonly Annotations[];
  const annotations: Annotations = {};
  for (const key of presentationAnnotationKeys) {
    const value = sources.find((source) => source[key] !== undefined)?.[key];
    if (value !== undefined) annotations[key] = value;
  }
  if (sources.some((source) => source.readOnly === true)) annotations.readOnly = true;
  return annotations;
}
