import type { ErrorObject } from 'ajv';
import { displayableErrors, errorTarget, schemaSummaryErrors } from './errorPaths';

type LocatedError = { error: ErrorObject; target: string[] };
type ErrorIndex = Map<string, LocatedError[]>;
const indexes = new WeakMap<ErrorObject[], WeakMap<ErrorObject[], ErrorIndex>>();
const pathKey = (segments: string[]) => JSON.stringify(segments);

function indexErrors(errors: ErrorObject[]): ErrorIndex {
  const index: ErrorIndex = new Map();
  for (const error of errors) {
    const target = errorTarget(error);
    const entry = { error, target };
    for (let length = 0; length <= target.length; length++) {
      const key = pathKey(target.slice(0, length));
      const existing = index.get(key);
      if (existing) existing.push(entry);
      else index.set(key, [entry]);
    }
  }
  return index;
}

export function displayableCellErrors(
  core: Parameters<typeof displayableErrors>[0],
  path: string[],
) {
  const { schema, additional } = displayableErrors(core);
  let secondary = indexes.get(schema);
  if (!secondary) indexes.set(schema, (secondary = new WeakMap()));
  let index = secondary.get(additional);
  if (!index) {
    index = indexErrors([...schemaSummaryErrors(schema), ...additional]);
    secondary.set(additional, index);
  }
  return index.get(pathKey(path)) ?? [];
}
