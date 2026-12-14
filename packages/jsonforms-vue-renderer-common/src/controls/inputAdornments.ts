type Description = { i18n?: string; tooltip?: string };

export type InputAdornmentOptions = { startAdornment?: unknown; endAdornment?: unknown };

export type InputAdornment =
  | ({ kind: 'text'; text: string } & Description)
  | ({ kind: 'icon'; icon: string; label: string; decorative?: false } & Description)
  | { kind: 'icon'; icon: string; decorative: true };

export function normalizeInputAdornments(value: unknown): InputAdornment[] {
  if (typeof value === 'string') return value ? [{ kind: 'text', text: value }] : [];
  return (Array.isArray(value) ? value : [value]).flatMap((raw): InputAdornment[] => {
    if (!raw || typeof raw !== 'object') return [];
    const entry = raw as Record<string, unknown>;
    const description = {
      i18n: typeof entry.i18n === 'string' && entry.i18n.trim() ? entry.i18n : undefined,
      tooltip: typeof entry.tooltip === 'string' ? entry.tooltip : undefined,
    };
    if (entry.kind === 'text' && typeof entry.text === 'string' && entry.text) {
      return [{ kind: 'text', text: entry.text, ...description }];
    }
    if (entry.kind !== 'icon' || typeof entry.icon !== 'string' || !entry.icon.trim()) return [];
    if (entry.decorative === true) {
      if (
        ['label', 'tooltip', 'i18n'].some((key) => Object.prototype.hasOwnProperty.call(entry, key))
      )
        return [];
      return [{ kind: 'icon', icon: entry.icon, decorative: true }];
    }
    return typeof entry.label === 'string' && entry.label.trim()
      ? [{ kind: 'icon', icon: entry.icon, label: entry.label, ...description }]
      : [];
  });
}
