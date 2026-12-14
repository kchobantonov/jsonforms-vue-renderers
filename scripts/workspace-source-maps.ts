import { readFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';

const packages = fileURLToPath(new URL('../packages/', import.meta.url));

// Compose the built workspace libraries' maps into the web component's map.
// The libraries themselves remain the input to the standalone bundle.
export function workspaceSourceMaps(): Plugin {
  return {
    name: 'jsonforms-workspace-source-maps',
    apply: 'build',
    enforce: 'pre',
    load(id) {
      const local = relative(packages, id).split(sep).join('/');
      if (!/^jsonforms-vue-[^/]+\/lib\/.+\.js$/.test(local)) return null;
      const code = readFileSync(id, 'utf8');
      const reference = /\/\/# sourceMappingURL=([^\s]+)\s*$/.exec(code);
      if (!reference) return null;
      const mapPath = resolve(dirname(id), reference[1]);
      const map = JSON.parse(readFileSync(mapPath, 'utf8'));
      map.sources = map.sources.map((source: string) =>
        resolve(dirname(mapPath), map.sourceRoot ?? '', source),
      );
      delete map.sourceRoot;
      return { code: code.slice(0, reference.index), map };
    },
  };
}
