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
