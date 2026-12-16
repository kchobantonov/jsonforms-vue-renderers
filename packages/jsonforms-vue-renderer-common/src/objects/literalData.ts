import { ownsProperty } from './additionalPropertySchema';

export const ownKey = (value: unknown, key: string): unknown =>
  value !== null && typeof value === 'object' && ownsProperty(value, key)
    ? (value as Record<string, unknown>)[key]
    : undefined;

export const readSegments = (value: unknown, segments: readonly string[]): unknown =>
  segments.reduce(ownKey, value);

export function replaceAtSegments(
  value: unknown,
  segments: readonly string[],
  replacement: unknown,
): unknown {
  const [key, ...remaining] = segments;
  if (key === undefined) return replacement;
  const next = replaceAtSegments(ownKey(value, key), remaining, replacement);
  if (Array.isArray(value)) {
    const copy = [...value];
    copy[Number(key)] = next;
    return copy;
  }
  return { ...(value as Record<string, unknown>), [key]: next };
}
