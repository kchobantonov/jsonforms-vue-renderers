import { expect, it } from 'vitest';
import { normalizeInputAdornments } from '@chobantonov/jsonforms-vue-renderer-common';

it('normalizes the three adornment shapes and preserves authored order', () => {
  expect(normalizeInputAdornments('kg')).toEqual([{ kind: 'text', text: 'kg' }]);
  expect(normalizeInputAdornments({ kind: 'text', text: 'Due', i18n: 'date.prefix' })).toEqual([
    { kind: 'text', text: 'Due', i18n: 'date.prefix', tooltip: undefined },
  ]);
  expect(
    normalizeInputAdornments([
      { kind: 'text', text: '<em>kg</em>' },
      'ignored',
      { kind: 'icon', icon: 'information', label: 'Help', tooltip: 'Explanation' },
    ]),
  ).toEqual([
    { kind: 'text', text: '<em>kg</em>', i18n: undefined, tooltip: undefined },
    { kind: 'icon', icon: 'information', label: 'Help', i18n: undefined, tooltip: 'Explanation' },
  ]);
});

it('omits invalid icons and rejects accessible metadata on decorative icons', () => {
  expect(
    normalizeInputAdornments([
      { kind: 'icon', icon: 'lock', decorative: true },
      { kind: 'icon', icon: 'lock', decorative: true, tooltip: 'Invalid' },
      { kind: 'icon', icon: 'lock', label: ' ' },
      { kind: 'icon', label: 'Missing icon' },
      { kind: 'text', text: '' },
      null,
    ]),
  ).toEqual([{ kind: 'icon', icon: 'lock', decorative: true }]);
});
