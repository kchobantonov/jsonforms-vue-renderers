import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mergeBrowserLineHits } from './browser-coverage.mjs';

test('browser hits supplement canonical lines and leave function and branch maps intact', () => {
  const source = 'packages/jsonforms-vue-extended-renderers/src/util/useFileSelection.ts';
  const report = [
    'TN:',
    `SF:${source}`,
    'FN:2,pick',
    'FNDA:0,pick',
    'BRDA:3,0,0,-',
    'DA:2,0,checksum',
    'DA:3,2',
    'DA:4,0',
    'LF:3',
    'LH:1',
    'end_of_record',
    '',
  ].join('\n');
  const result = mergeBrowserLineHits(report, new Map([[source, new Set([2, 3, 100])]]));
  assert.deepEqual(result, {
    merged: report.replace('DA:2,0,checksum', 'DA:2,1,checksum').replace('LH:1', 'LH:2'),
    added: 1,
    matched: 2,
    covered: 2,
    total: 3,
  });
});
