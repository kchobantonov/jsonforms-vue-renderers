export function linkRelations(value: unknown, newTab: boolean) {
  const tokens = typeof value === 'string' ? value.split(/\s+/).filter(Boolean) : [];
  if (!newTab) return tokens.join(' ') || undefined;

  const safe = tokens.filter((token) => token.toLowerCase() !== 'opener');
  const normalized = new Set(safe.map((token) => token.toLowerCase()));
  for (const required of ['noopener', 'noreferrer']) {
    if (!normalized.has(required)) safe.push(required);
  }
  return safe.join(' ');
}
