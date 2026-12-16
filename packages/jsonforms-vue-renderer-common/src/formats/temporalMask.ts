import { createTemporalMaskFormat } from '../controls/maskFormat';
import { computed } from 'vue';

const numericTokens = new Set([
  'YYYY',
  'YY',
  'M',
  'MM',
  'D',
  'DD',
  'H',
  'HH',
  'h',
  'hh',
  'm',
  'mm',
  's',
  'ss',
  'SSS',
]);
const digit = '\uE000';
const period = '\uE001';

function maskPattern(parts: string[], value: string) {
  let offset = 0;
  return parts
    .map((part) => {
      if (numericTokens.has(part)) {
        const width = part.length === 1 && /^\d{2}/.test(value.slice(offset)) ? 2 : part.length;
        offset += width;
        return digit.repeat(width);
      }
      if (part === 'A' || part === 'a') {
        offset += 2;
        return period.repeat(2);
      }
      const literal = part.startsWith('[') ? part.slice(1, -1) : part;
      if (value.startsWith(literal, offset)) offset += literal.length;
      return literal.replace(/!/g, '!!');
    })
    .join('');
}

/** Guide numeric Day.js formats. Formats with names or offsets keep ordinary text entry. */
export function createTemporalInputMask(format: string) {
  if (!format || format.includes(digit) || format.includes(period)) return;
  const parts = format.match(/\[[^\]]*\]|([A-Za-z])\1*|[^A-Za-z[]+|./g) ?? [];
  const unsupported = parts.some(
    (part) =>
      !numericTokens.has(part) &&
      part !== 'A' &&
      part !== 'a' &&
      !part.startsWith('[') &&
      /[A-Za-z]/.test(part),
  );
  if (unsupported || !parts.some((part) => numericTokens.has(part))) return;
  return createTemporalMaskFormat({
    mask: (value) => maskPattern(parts, value),
    tokens: { [digit]: { pattern: /\d/ }, [period]: { pattern: /[aApPmM]/ } },
    tokensReplace: true,
  });
}

export function useTemporalInputMask(
  getFormat: () => string,
  enabled: () => boolean,
  fallback?: (format: string) => ReturnType<typeof createTemporalInputMask>,
) {
  const activeFormat = computed(() => (enabled() ? getFormat() : undefined));
  return computed(() => {
    const format = activeFormat.value;
    return format === undefined
      ? undefined
      : (createTemporalInputMask(format) ?? fallback?.(format));
  });
}
