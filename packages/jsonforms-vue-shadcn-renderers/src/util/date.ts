import { parseTemporalText } from '@chobantonov/jsonforms-vue-renderer-common';
import dayjs from 'dayjs';

export { expandLocaleFormat } from '@chobantonov/jsonforms-vue-renderer-common';

export const parseDateTime = (value: unknown, formats: string[]): dayjs.Dayjs | undefined => {
  if (value === undefined || value === null || value === '') return undefined;
  for (const format of formats) {
    const strict = dayjs(String(value), format, true);
    if (strict.isValid()) return strict;
    const zoned = parseTemporalText(String(value), format);
    if (zoned) return dayjs(zoned.toDate());
  }
  const parsed = dayjs(String(value));
  return parsed.isValid() ? parsed : undefined;
};
