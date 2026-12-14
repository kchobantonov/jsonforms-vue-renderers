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
  segment.replace(/~1/g, '/').replace(/~0/g, '~');

const humanLabel = (segment: string) => {
  const label = segment.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[-_]+/g, ' ');
  return label.charAt(0).toUpperCase() + label.slice(1);
};

const resolveLabel = (error: DemoValidationError) => {
  const missingProperty = error.params?.missingProperty;
  if (missingProperty !== undefined) return humanLabel(missingProperty) || 'Form';
  const title = (error.schema as { title?: unknown } | null | undefined)?.title;
  if (typeof title === 'string' && title) return title;
  const path = error.instancePath ?? '';
  const segment = path.slice(path.lastIndexOf('/') + 1);
  return humanLabel(decodeJsonPointerSegment(segment)) || 'Form';
};

/**
 * Formats the JSON Forms validation errors for compact demo-shell tooltips.
 * Errors produced by the same schema rule are grouped, matching the renderer
 * validation badges used by the Vuetify demo.
 */
export const formatValidationErrors = (errors: readonly DemoValidationError[]): string[] => {
  const grouped = new Map<string, { labels: Set<string>; message: string }>();

  errors.forEach((error, index) => {
    const message = error.message ?? 'Invalid value';
    const key = error.schemaPath ? `${error.schemaPath}:${message}` : `${index}:${message}`;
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

  return Array.from(
    grouped.values(),
    ({ labels, message }) => `${Array.from(labels).join(', ')}: ${message}`,
  );
};
