import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { publicPackages, readJson, workspaceManifests } from '../release-policy.mjs';

test('all public Vue packages share one Changesets release group', () => {
  const config = readJson(new URL('../../.changeset/config.json', import.meta.url));
  assert.equal(config.fixed.length, 1);
  assert.deepEqual(
    [...config.fixed[0]].sort(),
    publicPackages()
      .map(({ manifest }) => manifest.name)
      .sort(),
  );
  assert.deepEqual(
    [...config.ignore].sort(),
    workspaceManifests()
      .filter(({ manifest }) => manifest.private)
      .map(({ manifest }) => manifest.name)
      .sort(),
  );
  assert.equal(config.access, 'public');
  assert.equal(config.baseBranch, 'master');
  assert.equal(new Set(publicPackages().map(({ manifest }) => manifest.version)).size, 1);
  for (const { directory, manifest } of publicPackages()) {
    assert.equal(manifest.publishConfig.access, 'public');
    assert.ok(existsSync(join(directory, 'CHANGELOG.md')), manifest.name);
  }
});

const supportedSpecVersion = '1.3.0';

test(`the workspace consumes JSON Forms Extended Spec ${supportedSpecVersion}`, () => {
  const spec = readJson(
    new URL(
      '../../node_modules/@chobantonov/jsonforms-extended-spec/package.json',
      import.meta.url,
    ),
  );
  assert.equal(spec.version, supportedSpecVersion);
});
