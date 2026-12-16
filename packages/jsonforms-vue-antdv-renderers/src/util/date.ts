import { parseTemporalText } from '@chobantonov/jsonforms-vue-renderer-common';
import dayjs, { type Dayjs } from 'dayjs';

export { expandLocaleFormat } from '@chobantonov/jsonforms-vue-renderer-common';

function parseWithOffsets(value: unknown, formats: string | string[]) {
  for (const format of [formats].flat()) {
    const parsed = parseTemporalText(value, format);
    if (parsed) return dayjs(parsed.toDate());
  }
}

export const parseDateTime = (value: unknown, formats: string | string[]): Dayjs | undefined => {
  if (value == null || value === '') {
    return undefined;
  }
  if (dayjs.isDayjs(value)) {
    return value.isValid() ? value : undefined;
  }
  const strict = dayjs(value as any, formats, true);
  if (strict.isValid()) return strict;
  const fallback = parseWithOffsets(value, formats) ?? dayjs(value as any);
  return fallback.isValid() ? fallback : undefined;
};
