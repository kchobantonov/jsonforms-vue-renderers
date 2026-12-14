import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const workspace = fileURLToPath(new URL('../', import.meta.url));
const project = process.cwd();
const [outDir, config = 'tsconfig.json'] = process.argv.slice(2);
const staging = mkdtempSync(join(tmpdir(), 'jsonforms-vue-types-'));

try {
  execFileSync(
    process.execPath,
    [
      join(workspace, 'node_modules/vue-tsc/bin/vue-tsc.js'),
      '--project',
      config,
      '--declaration',
      'true',
      '--declarationMap',
      'false',
      '--emitDeclarationOnly',
      'true',
      '--noEmit',
      'false',
      '--composite',
      'false',
      '--incremental',
      'true',
      '--tsBuildInfoFile',
      join(staging, 'cache'),
      '--rootDir',
      workspace,
      '--outDir',
      staging,
    ],
    { stdio: 'inherit' },
  );
  cpSync(join(staging, relative(workspace, project), 'src'), join(project, outDir), {
    recursive: true,
  });
} finally {
  rmSync(staging, { recursive: true, force: true });
}
