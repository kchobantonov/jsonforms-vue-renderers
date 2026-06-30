import dayjs, { type Dayjs } from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(customParseFormat);

export const parseDateTime = (
  value: unknown,
  formats: string | string[],
): Dayjs | undefined => {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  if (dayjs.isDayjs(value)) {
    return value.isValid() ? value : undefined;
  }
  const parsed = dayjs(value as any, formats, true);
  if (parsed.isValid()) {
    return parsed;
  }
  const fallback = dayjs(value as any);
  return fallback.isValid() ? fallback : undefined;
};
