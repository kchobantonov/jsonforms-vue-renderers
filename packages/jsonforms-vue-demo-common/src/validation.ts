import {
  createControlElement,
  createLabelDescriptionFrom,
  type JsonSchema,
} from '@jsonforms/core';

export interface DemoValidationError {
  instancePath?: string;
  schemaPath?: string;
  message?: string;
  schema?: unknown;
  params?: {
    missingProperty?: string;
  };
}

const decodeJsonPointerSegment = (segment: string) =>
  decodeURIComponent(segment.replace(/~1/g, '/').replace(/~0/g, '~'));

const fallbackLabel = (error: DemoValidationError) => {
  const missingProperty = error.params?.missingProperty;
  const path = missingProperty
    ? `${error.instancePath ?? ''}/${missingProperty}`
    : error.instancePath ?? '';
  const segments = path.split('/').filter(Boolean);
  const segment = segments[segments.length - 1];

  if (!segment) return 'Form';

  const label = decodeJsonPointerSegment(segment)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[-_]+/g, ' ');
  return label.charAt(0).toUpperCase() + label.slice(1);
};

const resolveLabel = (error: DemoValidationError) => {
  try {
    const label = createLabelDescriptionFrom(
      createControlElement(error.instancePath ?? ''),
      error.schema as JsonSchema,
    ).text;
    return label || fallbackLabel(error);
  } catch {
    return fallbackLabel(error);
  }
};

/**
 * Formats the JSON Forms validation errors for compact demo-shell tooltips.
 * Errors produced by the same schema rule are grouped, matching the renderer
 * validation badges used by the Vuetify and PrimeVue demos.
 */
export const formatValidationErrors = (
  errors: readonly DemoValidationError[],
): string[] => {
  const grouped = new Map<
    string,
    { labels: Set<string>; message: string }
  >();

  errors.forEach((error, index) => {
    const message = error.message ?? 'Invalid value';
    const key = error.schemaPath
      ? `${error.schemaPath}:${message}`
      : `${index}:${message}`;
    const current = grouped.get(key);
    const label = resolveLabel(error);

    if (current) {
      current.labels.add(label);
    } else {
      grouped.set(key, {
        labels: new Set([label]),
        message,
      });
    }
  });

  return Array.from(grouped.values(), ({ labels, message }) =>
    `${Array.from(labels).join(', ')}: ${message}`,
  );
};
