import { resolveData } from '@jsonforms/core';

export function nearestArrayItemPath(data: unknown, path: string): string | undefined {
  const segments = path.split('.');
  for (let end = segments.length - 1; end >= 0; end--) {
    if (!/^(0|[1-9]\d*)$/.test(segments[end])) continue;
    const parent = resolveData(data, segments.slice(0, end).join('.'));
    if (Array.isArray(parent)) return segments.slice(0, end + 1).join('.');
  }
}

export function nearestArrayItem(data: unknown, path: string) {
  const itemPath = nearestArrayItemPath(data, path);
  return itemPath === undefined ? undefined : resolveData(data, itemPath);
}
