import type { JsonFormsValidityEvent } from '@chobantonov/jsonforms-vue-extended-renderers';
import { computed, shallowRef } from 'vue';

export interface DemoValidationError {
  instancePath?: string;
  schemaPath?: string;
  keyword?: string;
  message?: string;
  schema?: unknown;
  params?: {
    missingProperty?: string;
    source?: unknown;
  };
}

const decodeJsonPointerSegment = (segment: string) =>
  segment.replace(/~1/g, '/').replace(/~0/g, '~');
const encodeJsonPointerSegment = (segment: string) =>
  segment.replace(/~/g, '~0').replace(/\//g, '~1');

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

function resolveLocation(error: DemoValidationError) {
  const parent = error.instancePath ?? '';
  const missingProperty = error.params?.missingProperty;
  const path =
    missingProperty === undefined
      ? parent
      : `${parent}/${encodeJsonPointerSegment(missingProperty)}`;
  const label = resolveLabel(error);
  // A nested pointer distinguishes fields with the same label, including array items.
  return path.indexOf('/', 1) < 0 ? label : `${label} (${path})`;
}

function resolveSource(error: DemoValidationError) {
  const source = error.params?.source;
  if (typeof source === 'string' && source.trim()) return humanLabel(source.trim());
  return error.keyword === 'server' ? 'Server' : '';
}

/**
 * Formats the JSON Forms validation errors for compact demo-shell tooltips.
 * Errors produced by the same schema rule are grouped, matching the renderer
 * validation badges used by the Vuetify demo.
 */
export const formatValidationErrors = (errors: readonly DemoValidationError[]): string[] => {
  const grouped = new Map<string, { locations: Set<string>; source: string; message: string }>();

  errors.forEach((error, index) => {
    const message = error.message ?? 'Invalid value';
    const source = resolveSource(error);
    const key = JSON.stringify([error.schemaPath || index, source, message]);
    const current = grouped.get(key);
    const location = resolveLocation(error);

    if (current) {
      current.locations.add(location);
    } else {
      grouped.set(key, {
        locations: new Set([location]),
        source,
        message,
      });
    }
  });

  return Array.from(
    grouped.values(),
    ({ locations, source, message }) =>
      `${Array.from(locations).join(', ')}${source ? ` (${source})` : ''}: ${message}`,
  );
};

function validationGroup(title: string, errors: readonly DemoValidationError[]) {
  return { title, count: errors.length, messages: formatValidationErrors(errors) };
}

export interface DemoValidationSummary {
  errorCount: number;
  label: string;
  groups: ReturnType<typeof validationGroup>[];
  pending: boolean;
  statusText: string;
}

function statusText(state: JsonFormsValidityEvent | undefined) {
  if (state?.pending) return 'Validation pending';
  return state?.current === false ? 'Schema not validated' : '';
}

export function useDemoValidation() {
  const state = shallowRef<JsonFormsValidityEvent>();
  const validation = computed<DemoValidationSummary>(() => {
    const groups = [
      validationGroup('Schema errors', state.value?.errors ?? []),
      validationGroup('Additional errors', state.value?.additionalErrors ?? []),
    ].filter(({ count }) => count > 0);
    const pending = state.value?.pending === true;
    const status = statusText(state.value);
    const labels = groups.map(({ title, count }) => `${title}: ${count}`);
    if (status) labels.push(status);
    return {
      errorCount: groups.reduce((total, group) => total + group.count, 0),
      label: labels.join(', '),
      groups,
      pending,
      statusText: status,
    };
  });
  return {
    validation,
    onValidityChange: (event: JsonFormsValidityEvent) => (state.value = event),
  };
}
