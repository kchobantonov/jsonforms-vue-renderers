import dayjs, { type Dayjs } from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import localeData from 'dayjs/plugin/localeData';
import localizedFormat from 'dayjs/plugin/localizedFormat';

dayjs.extend(customParseFormat);
dayjs.extend(localeData);
dayjs.extend(localizedFormat);

export const expandLocaleFormat = (format: string): string =>
  format.replace(/\b(LT|LTS|L{1,4})\b/g, (match) =>
    dayjs.localeData().longDateFormat(match),
  );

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
