import { expect, it } from 'vitest';
import { getLightDarkTheme } from '../src/util/util';

const palettes = new Map([
  ['light', false],
  ['dark', true],
  ['shrine', false],
  ['shrineDark', true],
  ['charcoal', true],
  ['paper', false],
  ['paperDark', false],
]);

it.each([
  [true, 'shrine', 'shrineDark'],
  [false, 'shrineDark', 'shrine'],
  [true, 'charcoal', 'charcoal'],
  [false, 'charcoal', 'light'],
  [true, 'paper', 'dark'],
  [false, 'paperDark', 'paperDark'],
  [false, 'removed', 'light'],
] as const)('resolves dark=%s and palette %s to %s', (dark, current, expected) => {
  expect(
    getLightDarkTheme(
      dark,
      current,
      (name) => palettes.has(name),
      (name) => palettes.get(name) ?? false,
    ),
  ).toBe(expected);
});
