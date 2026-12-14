import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { publicPackages, publishedEntries } from './release-policy.mjs';

const output = resolve(
  process.argv[2] ??
    process.env.JSONFORMS_PACKED_ARTIFACTS ??
    join(tmpdir(), 'jsonforms-vue-release-packs'),
);
mkdirSync(output, { recursive: true });

for (const { directory, manifest } of publicPackages()) {
  const archive = join(
    output,
    `${manifest.name.replace('@', '').replace('/', '-')}-${manifest.version}.tgz`,
  );
  execFileSync('pnpm', ['--config.ignore-scripts=true', 'pack', '--out', archive], {
    cwd: directory,
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const tar = (args) => execFileSync('tar', args, { encoding: 'utf8' });
  const packed = JSON.parse(tar(['-xOf', archive, 'package/package.json']));
  const files = new Set(tar(['-tf', archive]).trim().split('\n'));
  assert.equal(packed.name, manifest.name);
  assert.equal(packed.version, manifest.version);
  for (const section of ['dependencies', 'optionalDependencies', 'peerDependencies']) {
    for (const [name, version] of Object.entries(packed[section] ?? {})) {
      assert.doesNotMatch(
        version,
        /^(catalog:|workspace:)/,
        `${packed.name} leaves ${name} unresolved`,
      );
    }
  }
  const entries = publishedEntries(packed);
  assert.ok(entries.length > 0, `${packed.name} has no published entry`);
  for (const entry of entries) {
    assert.ok(files.has(`package/${entry.replace(/^\.\//, '')}`), `${packed.name} omits ${entry}`);
  }
  console.log(`Validated ${packed.name}@${packed.version}`);
}
console.log(`Release tarballs are in ${output}`);
