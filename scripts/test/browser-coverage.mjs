import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import convert from 'ast-v8-to-istanbul';
import { parseAstAsync } from 'vite-plus/test/node';

const workspace = fileURLToPath(new URL('../../', import.meta.url));

function workspaceSource(file) {
  const source = relative(workspace, file).split(sep).join('/');
  return /^packages\/jsonforms-vue-[^/]+\/src\/.+\.(ts|vue)$/.test(source) ? source : undefined;
}

async function mapScriptCoverage(entry, root, baseUrl) {
  if (!entry.source || !entry.url.startsWith(baseUrl)) return {};
  const reference = /\/\/# sourceMappingURL=([^\s]+)\s*$/.exec(entry.source)?.[1];
  if (!reference) return {};
  const mapUrl = new URL(reference, entry.url).href;
  assert.ok(mapUrl.startsWith(baseUrl), `Unexpected browser coverage map URL ${mapUrl}`);
  const mapPath = resolve(root, decodeURIComponent(mapUrl.slice(baseUrl.length)));
  assert.ok(mapPath.startsWith(root + sep), `Unexpected browser coverage map path ${mapPath}`);
  const map = JSON.parse(await readFile(mapPath, 'utf8'));
  map.sources = map.sources.map((source) =>
    resolve(dirname(mapPath), map.sourceRoot ?? '', source),
  );
  delete map.sourceRoot;
  if (!map.sources.some(workspaceSource)) return {};

  // A file-level directive in a bundled dependency would otherwise suppress
  // the whole script. Keep offsets and let the original sources supply hints.
  const code = entry.source.replace(
    /(?:istanbul|[cv]8|node:coverage)[ \t]+ignore[ \t]+file\b/g,
    (directive) => ' '.repeat(directive.length),
  );
  return convert({
    code,
    sourceMap: map,
    coverage: { url: pathToFileURL(mapPath.slice(0, -4)).href, functions: entry.functions },
    ast: await parseAstAsync(entry.source),
  });
}

export async function collectBrowserLineHits(page, root, baseUrl) {
  const hits = new Map();
  for (const entry of await page.coverage.stopJSCoverage()) {
    const results = await mapScriptCoverage(entry, root, baseUrl);
    for (const coverage of Object.values(results)) {
      const source = workspaceSource(coverage.path);
      if (!source) continue;
      const lines = hits.get(source) ?? new Set();
      for (const [statement, count] of Object.entries(coverage.s)) {
        if (count) lines.add(coverage.statementMap[statement].start.line);
      }
      hits.set(source, lines);
    }
  }
  return hits;
}

export function mergeLineHits(target, source) {
  for (const [file, lines] of source) {
    const combined = target.get(file) ?? new Set();
    for (const line of lines) combined.add(line);
    target.set(file, combined);
  }
}

// The unit run owns the source inventory and branch, function, and statement
// maps. Only supplement canonical lines, since the bundle maps can differ.
export function mergeBrowserLineHits(report, browserHits) {
  let added = 0;
  let matched = 0;
  let covered = 0;
  let total = 0;
  const merged = report
    .split('end_of_record')
    .map((record) => {
      const filename = /^SF:(.+)$/m.exec(record)?.[1];
      if (!filename) return record;
      const hits = browserHits.get(workspaceSource(resolve(workspace, filename)));
      let fileCovered = 0;
      const withHits = record.replace(/^DA:(\d+),(\d+)(?=,|$)/gm, (row, line, count) => {
        total += 1;
        const hit = hits?.has(Number(line));
        if (hit) matched += 1;
        if (Number(count) > 0) {
          fileCovered += 1;
          return row;
        }
        if (!hit) return row;
        fileCovered += 1;
        added += 1;
        return `DA:${line},1`;
      });
      covered += fileCovered;
      return withHits.replace(/^LH:\d+$/m, `LH:${fileCovered}`);
    })
    .join('end_of_record');
  return { merged, added, matched, covered, total };
}

export async function reportBrowserCoverage(browserHits) {
  const coverage = resolve(workspace, 'coverage');
  const unitReport = await readFile(resolve(coverage, 'lcov.info'), 'utf8');
  const { merged, added, matched, covered, total } = mergeBrowserLineHits(unitReport, browserHits);
  assert.ok(matched, 'Browser coverage matched no canonical source lines');
  const output = resolve(coverage, 'combined');
  await mkdir(output, { recursive: true });
  const linesBySource = Object.fromEntries(
    [...browserHits.keys()]
      .sort()
      .map((file) => [file, [...browserHits.get(file)].sort((a, b) => a - b)]),
  );
  await Promise.all([
    writeFile(resolve(output, 'lcov.info'), merged),
    writeFile(resolve(output, 'browser-lines.json'), JSON.stringify(linesBySource, null, 2) + '\n'),
  ]);
  const percentage = ((covered / total) * 100).toFixed(2);
  console.log(
    `Combined line coverage ${percentage}% (${covered}/${total}, ${added} added by Chromium)`,
  );
}
