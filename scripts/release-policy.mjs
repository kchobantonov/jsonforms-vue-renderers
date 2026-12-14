import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
export const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
export const workspaceManifests = () =>
  ['packages', 'apps'].flatMap((scope) =>
    readdirSync(join(root, scope), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map(({ name }) => {
        const directory = join(root, scope, name);
        return { directory, manifest: readJson(join(directory, 'package.json')) };
      }),
  );
export const publicPackages = () =>
  workspaceManifests().filter(({ manifest }) => !manifest.private);

export function publishedEntries(manifest) {
  const exports = (value) => {
    if (typeof value === 'string') return [value];
    if (value && typeof value === 'object') return Object.values(value).flatMap(exports);
    return [];
  };
  return [
    ...new Set([
      manifest.main,
      manifest.module,
      manifest.types,
      manifest.typings,
      manifest.style,
      manifest.unpkg,
      manifest.jsdelivr,
      ...exports(manifest.exports),
    ]),
  ]
    .filter(Boolean)
    .filter((entry) => !entry.includes('*'));
}
