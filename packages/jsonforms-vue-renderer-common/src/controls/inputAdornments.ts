import { computed } from 'vue';
import { presentationWarning, watchUIDiagnostics } from '../validation/uiDiagnostics';

type Description = { i18n?: string; tooltip?: string };

export type InputAdornmentOptions = { startAdornment?: unknown; endAdornment?: unknown };

export type InputAdornment =
  | ({ kind: 'text'; text: string } & Description)
  | ({ kind: 'icon'; icon: string; label: string; decorative?: false } & Description)
  | { kind: 'icon'; icon: string; decorative: true };

const isNonblank = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

function description(entry: Record<string, unknown>): Description {
  return {
    i18n: isNonblank(entry.i18n) ? entry.i18n : undefined,
    tooltip: typeof entry.tooltip === 'string' ? entry.tooltip : undefined,
  };
}

function normalizeIcon(entry: Record<string, unknown>): InputAdornment[] {
  if (!isNonblank(entry.icon)) return [];
  if (entry.decorative === true) {
    const hasDescription = ['label', 'tooltip', 'i18n'].some((key) =>
      Object.prototype.hasOwnProperty.call(entry, key),
    );
    return hasDescription ? [] : [{ kind: 'icon', icon: entry.icon, decorative: true }];
  }
  return isNonblank(entry.label)
    ? [{ kind: 'icon', icon: entry.icon, label: entry.label, ...description(entry) }]
    : [];
}

function normalizeEntry(raw: unknown): InputAdornment[] {
  if (!raw || typeof raw !== 'object') return [];
  const entry = raw as Record<string, unknown>;
  if (entry.kind === 'icon') return normalizeIcon(entry);
  if (entry.kind === 'text' && typeof entry.text === 'string' && entry.text) {
    return [{ kind: 'text', text: entry.text, ...description(entry) }];
  }
  return [];
}

export function normalizeInputAdornments(value: unknown): InputAdornment[] {
  if (typeof value === 'string') return value ? [{ kind: 'text', text: value }] : [];
  return (Array.isArray(value) ? value : [value]).flatMap(normalizeEntry);
}
const edges = ['startAdornment', 'endAdornment'] as const;

function authoredAdornmentCount(value: unknown): number {
  if (value === undefined || value === '') return 0;
  return Array.isArray(value) ? value.length : 1;
}

export function useInputAdornments(options: () => InputAdornmentOptions | undefined) {
  const startAdornments = computed(() => normalizeInputAdornments(options()?.startAdornment));
  const endAdornments = computed(() => normalizeInputAdornments(options()?.endAdornment));

  watchUIDiagnostics(
    () =>
      edges.flatMap((option) => {
        const authored = authoredAdornmentCount(options()?.[option]);
        const entries = option === 'startAdornment' ? startAdornments : endAdornments;
        if (authored === entries.value.length) return [];
        return [
          {
            ...presentationWarning(
              'adornment.invalid',
              'An input adornment does not match the text or icon format and was ignored.',
            ),
            details: { option },
          },
        ];
      }),
    ({ code, details }) => `${code}:${details?.option}`,
  );

  return { startAdornments, endAdornments };
}

export function watchUnsupportedInputAdornments(
  options: () => InputAdornmentOptions | undefined,
  path: () => string,
) {
  watchUIDiagnostics(
    () => {
      const authored = options();
      if (!edges.some((edge) => authoredAdornmentCount(authored?.[edge]) > 0)) return [];
      return [
        {
          ...presentationWarning(
            'adornment.unsupportedVariant',
            'This control has no supported input adornment boundary.',
          ),
          details: { path: path() },
        },
      ];
    },
    ({ code, details }) => `${code}:${details?.path}`,
  );
}
