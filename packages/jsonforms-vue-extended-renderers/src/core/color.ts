import { and, formatIs, isStringControl, optionIs, or, rankWith } from '@jsonforms/core';

export const COLOR_PATTERN = '^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$';
export const COLOR_REGEX = new RegExp(COLOR_PATTERN);

export type ColorSaveFormat = 'hex' | 'hex3' | 'rgb' | 'hsb';
export type RgbaColor = { r: number; g: number; b: number; a: number };

export function resolveColorSaveFormat(value: unknown): ColorSaveFormat {
  return value === 'hex3' || value === 'rgb' || value === 'hsb' ? value : 'hex';
}

const normalizeHue = (hue: number) => ((Math.round(hue) % 360) + 360) % 360;
const channel = (value: number) => Math.round(value * 255);
const byte = (value: number) => value.toString(16).padStart(2, '0');

function parseHex(text: string): RgbaColor {
  const digits = text.slice(1);
  const full =
    digits.length === 3 ? [...digits].map((character) => character.repeat(2)).join('') : digits;
  const pairs = full.match(/../g)!;
  const [r, g, b, a = 255] = pairs.map((pair) => parseInt(pair, 16));
  return { r, g, b, a: a / 255 };
}

function fromHue(
  hue: number,
  saturation: number,
  amount: number,
  lightness: boolean,
  a: number,
): RgbaColor {
  const sector = normalizeHue(hue) / 60;
  const level = amount / 100;
  const chroma = ((lightness ? 1 - Math.abs(2 * level - 1) : level) * saturation) / 100;
  const offset = lightness ? level - chroma / 2 : level - chroma;
  const cross = chroma * (1 - Math.abs((sector % 2) - 1));
  const [r, g, b] = [
    [chroma, cross, 0],
    [cross, chroma, 0],
    [0, chroma, cross],
    [0, cross, chroma],
    [cross, 0, chroma],
    [chroma, 0, cross],
  ][Math.floor(sector)];
  return { r: channel(r + offset), g: channel(g + offset), b: channel(b + offset), a };
}

function parseRgbChannels(parts: string[], values: number[], a: number): RgbaColor | undefined {
  if (parts.some((part) => part.endsWith('%'))) return;
  if (values.some((value) => !Number.isInteger(value) || value < 0 || value > 255)) return;
  const [r, g, b] = values;
  return { r, g, b, a };
}

function parseHueChannels(parts: string[], values: number[], lightness: boolean, a: number) {
  const [hue, saturation, amount] = values;
  if (parts[0].endsWith('%') || saturation < 0 || saturation > 100 || amount < 0 || amount > 100)
    return;
  return fromHue(hue, saturation, amount, lightness, a);
}

function readColorParts(text: string) {
  const parts = text.split(',').map((part) => part.trim());
  if (parts.length !== 3 && parts.length !== 4) return;
  if (parts.some((part) => !/^[+-]?(?:\d+\.?\d*|\.\d+)%?$/.test(part))) return;
  const values = parts.map((part) => Number(part.replace(/%$/, '')));
  if (!values.every(Number.isFinite)) return;
  const opacity = values[3] ?? 1;
  const a = parts[3]?.endsWith('%') ? opacity / 100 : opacity;
  if (a < 0 || a > 1) return;
  return { parts, values, a };
}

function parseFunctionalColor(text: string): RgbaColor | undefined {
  const match = /^(rgb|hsl|hsb)a?\(([^()]*)\)$/i.exec(text);
  if (!match) return;
  const parsed = readColorParts(match[2]);
  if (!parsed) return;
  const { parts, values, a } = parsed;
  const notation = match[1].toLowerCase();
  return notation === 'rgb'
    ? parseRgbChannels(parts.slice(0, 3), values.slice(0, 3), a)
    : parseHueChannels(parts, values, notation === 'hsl', a);
}

export function parseColor(value: unknown): RgbaColor | undefined {
  if (typeof value !== 'string') return;
  const text = value.trim();
  return COLOR_REGEX.test(text) ? parseHex(text) : parseFunctionalColor(text);
}

export const isColor = (value: unknown): value is string => parseColor(value) !== undefined;

function rgbToHsb({ r, g, b }: RgbaColor): [number, number, number] {
  const max = Math.max(r, g, b);
  const delta = max - Math.min(r, g, b);
  let sector = 0;
  if (delta) {
    if (max === r) sector = (g - b) / delta;
    else if (max === g) sector = 2 + (b - r) / delta;
    else sector = 4 + (r - g) / delta;
  }
  return [
    normalizeHue(sector * 60),
    Math.round(max ? (100 * delta) / max : 0),
    Math.round((max * 100) / 255),
  ];
}

export function serializeColor(color: RgbaColor, format: ColorSaveFormat): string | undefined {
  const { r, g, b, a } = color;
  const alpha = Math.round(a * 100) / 100;
  const transparent = a < 1;
  switch (format) {
    case 'hex3':
      return transparent
        ? undefined
        : '#' + [r, g, b].map((value) => Math.round(value / 17).toString(16)).join('');
    case 'rgb':
      return transparent ? `rgba(${r}, ${g}, ${b}, ${alpha})` : `rgb(${r}, ${g}, ${b})`;
    case 'hsb': {
      const [h, s, brightness] = rgbToHsb(color);
      return transparent
        ? `hsba(${h}, ${s}%, ${brightness}%, ${alpha})`
        : `hsb(${h}, ${s}%, ${brightness}%)`;
    }
    case 'hex':
      return `#${byte(r)}${byte(g)}${byte(b)}${transparent ? byte(channel(a)) : ''}`;
  }
}

/**
 * Converts the JSON value into a value accepted by the native color input.
 * Three-digit colors are expanded and alpha is intentionally omitted because
 * native color inputs only consistently support six-digit hex values.
 */
export const toColorInputValue = (value: unknown, fallback = '#000000'): string => {
  const color = parseColor(value);
  return color ? `#${byte(color.r)}${byte(color.g)}${byte(color.b)}` : fallback;
};

/** Keeps only a leading hash and at most eight hexadecimal digits. */
export const sanitizeColorValue = (value: unknown): string => {
  if (typeof value !== 'string') return '';
  const digits = value.replace(/[^0-9a-f]/gi, '').slice(0, 8);
  return digits ? `#${digits}` : value.includes('#') ? '#' : '';
};

export const createColorCommitter = (commit: (value: string) => void, wait = 150) => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pendingValue: string | undefined;
  const cancel = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    pendingValue = undefined;
  };
  const flush = () => {
    if (pendingValue === undefined) return;
    const value = pendingValue;
    cancel();
    commit(value);
  };
  const schedule = (value: string) => {
    if (timer !== undefined) clearTimeout(timer);
    pendingValue = value;
    timer = setTimeout(flush, wait);
  };
  return { cancel, flush, schedule };
};

export const isColorControl = and(
  isStringControl,
  or(formatIs('color'), optionIs('format', 'color')),
);
export const colorControlTester = rankWith(2, isColorControl);
export const colorCellTester = rankWith(2, isColorControl);
