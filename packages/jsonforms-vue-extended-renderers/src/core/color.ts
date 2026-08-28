import { and, formatIs, isStringControl, rankWith } from '@jsonforms/core';

export const COLOR_PATTERN = '^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$';
export const COLOR_REGEX = new RegExp(COLOR_PATTERN);

export const isColor = (value: unknown): value is string =>
  typeof value === 'string' && COLOR_REGEX.test(value);

/**
 * Converts the JSON value into a value accepted by the native color input.
 * Three-digit colors are expanded and alpha is intentionally omitted because
 * native color inputs only consistently support six-digit hex values.
 */
export const toColorInputValue = (value: unknown, fallback = '#000000'): string => {
  if (!isColor(value)) return fallback;
  if (value.length === 4) {
    const [red, green, blue] = value.slice(1);
    return `#${red}${red}${green}${green}${blue}${blue}`;
  }
  return value.slice(0, 7);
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

export const isColorControl = and(isStringControl, formatIs('color'));
export const colorControlTester = rankWith(2, isColorControl);
export const colorCellTester = rankWith(2, isColorControl);
